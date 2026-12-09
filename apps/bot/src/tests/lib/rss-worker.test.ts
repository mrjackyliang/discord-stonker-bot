import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  isPublicInternetAddress,
  parseFeedItems,
  processRssFetchJob,
} from '../../lib/rss-worker.js';

import type { Lib_RssWorker_ParseFeedItems_Returns } from '../../types/lib/rss-worker.d.ts';
import type {
  Tests_Lib_RssWorker_CreateJob_Overrides,
  Tests_Lib_RssWorker_CreateJob_Returns,
  Tests_Lib_RssWorker_FakeResponse_Body,
  Tests_Lib_RssWorker_FakeResponse_Headers,
  Tests_Lib_RssWorker_FakeResponse_Returns,
  Tests_Lib_RssWorker_FakeResponse_StatusCode,
  Tests_Lib_RssWorker_FeedXml,
  Tests_Lib_RssWorker_IdentifierOf_Returns,
  Tests_Lib_RssWorker_IdentifierOf_Value,
  Tests_Lib_RssWorker_LoggerModule,
  Tests_Lib_RssWorker_Mocks,
  Tests_Lib_RssWorker_Pool,
  Tests_Lib_RssWorker_RequestOptions,
  Tests_Lib_RssWorker_RespondWith_EventName,
  Tests_Lib_RssWorker_RespondWith_Listener,
  Tests_Lib_RssWorker_RespondWith_Next,
  Tests_Lib_RssWorker_RespondWith_Responses,
  Tests_Lib_RssWorker_RespondWith_Returns,
} from '../../types/tests/lib/rss-worker.test.d.ts';

/**
 * Rss Worker - Mocks.
 *
 * Stands in for DNS, the HTTPS client, the feed cursor store, and the log writer,
 * so no test leaves the machine or touches a database.
 *
 * @since 4.2.3
 */
const mocks: Tests_Lib_RssWorker_Mocks = vi.hoisted(() => ({
  enqueueRssItems: vi.fn(),
  getRssFeedCursor: vi.fn(),
  lookup: vi.fn(),
  request: vi.fn(),
  writeLog: vi.fn(),
}));

vi.mock('node:dns/promises', () => ({
  lookup: mocks['lookup'],
}));

vi.mock('node:https', () => ({
  request: mocks['request'],
}));

vi.mock('../../lib/database.js', () => ({
  enqueueRssItems: mocks['enqueueRssItems'],
  getRssFeedCursor: mocks['getRssFeedCursor'],
}));

vi.mock('../../lib/logger.js', async (importOriginal) => ({
  ...(await importOriginal<Tests_Lib_RssWorker_LoggerModule>()),
  writeLog: mocks['writeLog'],
}));

/**
 * Rss Worker - Pool.
 *
 * The database pool handed to the job. The cursor store is mocked, so it is
 * never queried.
 *
 * @since 4.2.3
 */
const pool: Tests_Lib_RssWorker_Pool = Object.create(null);

/**
 * Rss Worker - Feed XML.
 *
 * An RSS feed with one already-seen post, one new post under the allowed path,
 * and one post on another site.
 *
 * @since 4.2.3
 */
const feedXml: Tests_Lib_RssWorker_FeedXml = [
  '<?xml version="1.0"?>',
  '<rss version="2.0"><channel>',
  '<item><title>Seen post</title><link>https://example.com/news/seen</link><guid>seen</guid></item>',
  '<item><title>New post</title><link>https://example.com/news/new?utm_source=feed</link><guid>new</guid></item>',
  '<item><title>Offsite post</title><link>https://other.example.org/post</link><guid>offsite</guid></item>',
  '</channel></rss>',
].join('');

/**
 * Rss Worker - Identifier Of.
 *
 * Hashes a feed item's raw identifier the same way the worker stores it.
 * Tests use it to name items in the cursor.
 *
 * @param {Tests_Lib_RssWorker_IdentifierOf_Value} value - Value.
 *
 * @returns {Tests_Lib_RssWorker_IdentifierOf_Returns}
 *
 * @since 4.2.3
 */
function identifierOf(value: Tests_Lib_RssWorker_IdentifierOf_Value): Tests_Lib_RssWorker_IdentifierOf_Returns {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * Rss Worker - Create Job.
 *
 * Builds an RSS fetch job for one feed, with any field replaced by the overrides.
 * The default posts new items under https://example.com/news.
 *
 * @param {Tests_Lib_RssWorker_CreateJob_Overrides} overrides - Overrides.
 *
 * @returns {Tests_Lib_RssWorker_CreateJob_Returns}
 *
 * @since 4.2.3
 */
function createJob(overrides: Tests_Lib_RssWorker_CreateJob_Overrides): Tests_Lib_RssWorker_CreateJob_Returns {
  return {
    attempts: 0,
    id: 'job-1',
    payload: {
      allowedUrls: ['https://example.com/news'],
      channelIdentifier: '1209383231867326487',
      feedKey: 'f'.repeat(64),
      followRedirects: false,
      guildIdentifier: '1197999049190674442',
      messageTemplate: '%ITEM_TITLE% %ITEM_LINK%',
      name: 'Example news',
      removeParameters: true,
      url: 'https://example.com/feed.xml',
      userAgent: 'StonkerBot/4.2',
      ...overrides,
    },
    type: 'rss.fetch',
  };
}

/**
 * Rss Worker - Fake Response.
 *
 * Builds an HTTPS response stream with a status, headers, and an optional body,
 * the same shape the worker reads from Node's request callback.
 *
 * @param {Tests_Lib_RssWorker_FakeResponse_StatusCode} statusCode - Status code.
 * @param {Tests_Lib_RssWorker_FakeResponse_Headers}    headers    - Headers.
 * @param {Tests_Lib_RssWorker_FakeResponse_Body}       body       - Body.
 *
 * @returns {Tests_Lib_RssWorker_FakeResponse_Returns}
 *
 * @since 4.2.3
 */
function fakeResponse(statusCode: Tests_Lib_RssWorker_FakeResponse_StatusCode, headers: Tests_Lib_RssWorker_FakeResponse_Headers, body: Tests_Lib_RssWorker_FakeResponse_Body): Tests_Lib_RssWorker_FakeResponse_Returns {
  return Object.assign(Readable.from((body === undefined) ? [] : [Buffer.from(body)]), {
    headers,
    statusCode,
  });
}

/**
 * Rss Worker - Respond With.
 *
 * Answers each HTTPS request with the next queued response, or fails the request
 * when the queued entry is an error.
 *
 * @param {Tests_Lib_RssWorker_RespondWith_Responses} responses - Responses.
 *
 * @returns {Tests_Lib_RssWorker_RespondWith_Returns}
 *
 * @since 4.2.3
 */
function respondWith(responses: Tests_Lib_RssWorker_RespondWith_Responses): Tests_Lib_RssWorker_RespondWith_Returns {
  mocks['request'].mockImplementation((_options, callback) => {
    const next: Tests_Lib_RssWorker_RespondWith_Next = responses.shift();

    return {
      once: (_eventName: Tests_Lib_RssWorker_RespondWith_EventName, listener: Tests_Lib_RssWorker_RespondWith_Listener) => ({
        end: () => {
          if (next instanceof Error) {
            listener(next);
          } else if (next !== undefined) {
            callback(next);
          }

          return;
        },
      }),
    };
  });

  return;
}

beforeEach(() => {
  mocks['enqueueRssItems'].mockReset().mockResolvedValue(0);

  mocks['getRssFeedCursor'].mockReset().mockResolvedValue(undefined);

  mocks['lookup'].mockReset().mockResolvedValue([{
    address: '93.184.216.34',
    family: 4,
  }]);

  mocks['request'].mockReset();

  mocks['writeLog'].mockReset();

  return;
});

/**
 * Rss Worker - Safe Feed Processing.
 *
 * Verifies supported feed dialects, URL normalization, XML hardening, and
 * public-network classification without performing live provider requests.
 *
 * @since 4.0.0
 */
describe('safe feed processing', () => {
  it('normalizes Rss items and removes tracking parameters', () => {
    const items: Lib_RssWorker_ParseFeedItems_Returns = parseFeedItems([
      '<?xml version="1.0"?>',
      '<rss version="2.0"><channel>',
      '<item><title>Patch Notes</title><link>https://example.com/news/patch-notes?utm_source=test#changes</link><guid>patch-1</guid></item>',
      '<item><title>Event Recap</title><link>https://example.com/news/event-recap</link><guid>recap-1</guid></item>',
      '</channel></rss>',
    ].join(''), true);

    expect(items).toHaveLength(2);

    expect(items[0]).toMatchObject({
      identifier: expect.any(String),
      link: 'https://example.com/news/patch-notes',
      title: 'Patch Notes',
    });

    return;
  });

  it('normalizes Atom alternate links while retaining query parameters', () => {
    const items: Lib_RssWorker_ParseFeedItems_Returns = parseFeedItems([
      '<?xml version="1.0"?>',
      '<feed xmlns="http://www.w3.org/2005/Atom">',
      '<entry><title>Server update</title><id>update-1</id>',
      '<link rel="self" href="https://example.com/feed.xml"/>',
      '<link rel="alternate" href="https://example.com/blog/server-update?lang=en#top"/>',
      '</entry></feed>',
    ].join(''), false);

    expect(items).toMatchObject([{
      link: 'https://example.com/blog/server-update?lang=en',
      title: 'Server update',
    }]);

    return;
  });

  it('rejects document types and non-public network destinations', () => {
    expect(() => parseFeedItems([
      '<!DOCTYPE rss [<!ENTITY secret SYSTEM "file:///etc/passwd">]>',
      '<rss><channel><item><title>&secret;</title>',
      '<link>https://example.com/item</link></item></channel></rss>',
    ].join(''), true)).toThrow('document type');

    expect(isPublicInternetAddress('127.0.0.1')).toBe(false);

    expect(isPublicInternetAddress('169.254.169.254')).toBe(false);

    expect(isPublicInternetAddress('::1')).toBe(false);

    expect(isPublicInternetAddress('2001:db8::1')).toBe(false);

    expect(isPublicInternetAddress('1.1.1.1')).toBe(true);

    expect(isPublicInternetAddress('2606:4700:4700::1111')).toBe(true);

    return;
  });

  it('reads rdf feeds and fills in a title and identifier when they are missing', () => {
    const items: Lib_RssWorker_ParseFeedItems_Returns = parseFeedItems([
      '<?xml version="1.0"?>',
      '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
      '<item><link>https://example.com/rdf/first</link></item>',
      '</rdf:RDF>',
    ].join(''), true);

    expect(items).toEqual([{
      identifier: identifierOf('https://example.com/rdf/first'),
      link: 'https://example.com/rdf/first',
      title: 'New feed item',
    }]);

    return;
  });

  it('skips items without a safe https link and items it has already read', () => {
    const items: Lib_RssWorker_ParseFeedItems_Returns = parseFeedItems([
      '<?xml version="1.0"?>',
      '<rss version="2.0"><channel>',
      '<item><title>Plain http</title><link>http://example.com/http</link></item>',
      '<item><title>Credentials</title><link>https://user:pass@example.com/private</link></item>',
      '<item><title>Not a link</title><link>not a url</link></item>',
      '<item><title>No link</title></item>',
      '<item><title>Kept</title><link>https://example.com/kept</link><guid>kept</guid></item>',
      '<item><title>Repeat</title><link>https://example.com/repeat</link><guid>kept</guid></item>',
      '</channel></rss>',
    ].join(''), false);

    expect(items).toEqual([{
      identifier: identifierOf('kept'),
      link: 'https://example.com/kept',
      title: 'Kept',
    }]);

    return;
  });

  it('falls back to the first non-alternate atom link and reads links given as text', () => {
    const items: Lib_RssWorker_ParseFeedItems_Returns = parseFeedItems([
      '<?xml version="1.0"?>',
      '<feed xmlns="http://www.w3.org/2005/Atom">',
      '<entry><title>Enclosure only</title><id>enclosure</id>',
      '<link rel="enclosure" href="https://example.com/media/clip.mp4"/>',
      '<link rel="related" href="https://example.com/related"/>',
      '</entry>',
      '<entry><title>Text link</title><id>text</id>',
      '<link rel="related">https://example.com/text-link</link>',
      '</entry>',
      '<entry><title>Empty link</title><id>empty</id><link rel="alternate"/></entry>',
      '</feed>',
    ].join(''), false);

    expect(items.map((item) => item['link'])).toEqual([
      'https://example.com/media/clip.mp4',
      'https://example.com/text-link',
    ]);

    return;
  });

  it('rejects broken xml and documents that are not feeds', () => {
    expect(() => parseFeedItems('<rss><channel><item>', true)).toThrow('RSS provider returned invalid XML.');

    expect(() => parseFeedItems('<html><body>Not a feed</body></html>', true)).toThrow('RSS provider returned an unsupported feed document.');

    return;
  });

  return;
});

/**
 * Rss Worker - Feed Fetching.
 *
 * Runs whole fetch jobs against stubbed DNS and HTTPS answers, checking what is
 * stored and what is posted for each kind of answer.
 *
 * @since 4.2.3
 */
describe('feed fetching', () => {
  it('baselines a new feed without posting the items already in it', async () => {
    respondWith([fakeResponse(200, {
      'content-type': 'application/rss+xml',
      'etag': '"v1"',
      'last-modified': 'Mon, 30 Nov 2026 10:00:00 GMT',
    }, feedXml)]);

    await processRssFetchJob(createJob({}), pool);

    const requestOptions: Tests_Lib_RssWorker_RequestOptions = mocks['request'].mock.calls[0]![0];

    expect(requestOptions).toMatchObject({
      headers: {
        'Host': 'example.com',
        'User-Agent': 'StonkerBot/4.2',
      },
      hostname: '93.184.216.34',
      method: 'GET',
      path: '/feed.xml',
      port: 443,
      servername: 'example.com',
    });

    expect(mocks['enqueueRssItems']).toHaveBeenCalledWith(
      pool,
      '1197999049190674442',
      'f'.repeat(64),
      '"v1"',
      'Mon, 30 Nov 2026 10:00:00 GMT',
      [
        identifierOf('seen'),
        identifierOf('new'),
        identifierOf('offsite'),
      ],
      true,
      [],
    );

    return;
  });

  it('posts only unseen items under the allowed links and sends the saved cache headers', async () => {
    mocks['getRssFeedCursor'].mockResolvedValue({
      etag: '"v1"',
      initialized: true,
      lastModified: 'Mon, 30 Nov 2026 10:00:00 GMT',
      seenItems: [identifierOf('seen')],
    });

    respondWith([fakeResponse(200, {
      etag: [
        '"v2"',
        '"ignored"',
      ],
    }, feedXml)]);

    await processRssFetchJob(createJob({}), pool);

    const requestOptions: Tests_Lib_RssWorker_RequestOptions = mocks['request'].mock.calls[0]![0];

    expect(requestOptions['headers']).toMatchObject({
      'If-Modified-Since': 'Mon, 30 Nov 2026 10:00:00 GMT',
      'If-None-Match': '"v1"',
    });

    expect(mocks['enqueueRssItems']).toHaveBeenCalledWith(
      pool,
      '1197999049190674442',
      'f'.repeat(64),
      '"v2"',
      undefined,
      [
        identifierOf('seen'),
        identifierOf('new'),
        identifierOf('offsite'),
      ],
      true,
      [{
        dedupeKey: `rss-item:1197999049190674442:${'f'.repeat(64)}:${identifierOf('new')}`,
        payload: {
          channelIdentifier: '1209383231867326487',
          content: 'New post https://example.com/news/new',
          guildIdentifier: '1197999049190674442',
          reactions: [],
          ruleName: 'Example news',
        },
        type: 'discord.message.send',
      }],
    );

    return;
  });

  it('stops without storing anything when the feed has not changed', async () => {
    mocks['getRssFeedCursor'].mockResolvedValue({
      etag: '"v1"',
      initialized: true,
      lastModified: undefined,
      seenItems: [],
    });

    respondWith([fakeResponse(304, { etag: '"v1"' }, undefined)]);

    await processRssFetchJob(createJob({}), pool);

    expect(mocks['enqueueRssItems']).not.toHaveBeenCalled();

    expect(mocks['writeLog']).toHaveBeenCalledWith('info', 'worker', 'rss_feed_not_modified', expect.objectContaining({
      name: 'Example news',
    }));

    return;
  });

  it('follows a feed redirect only when redirect following is on', async () => {
    respondWith([
      fakeResponse(301, { location: '/feeds/main.xml' }, undefined),
      fakeResponse(200, {}, feedXml),
    ]);

    await processRssFetchJob(createJob({ followRedirects: true }), pool);

    const redirectedOptions: Tests_Lib_RssWorker_RequestOptions = mocks['request'].mock.calls[1]![0];

    expect(redirectedOptions['path']).toBe('/feeds/main.xml');

    expect(mocks['enqueueRssItems']).toHaveBeenCalledOnce();

    respondWith([fakeResponse(302, { location: '/feeds/main.xml' }, undefined)]);

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS feed redirected while redirect following is disabled.');

    respondWith([fakeResponse(307, {}, undefined)]);

    await expect(processRssFetchJob(createJob({ followRedirects: true }), pool)).rejects.toThrow('RSS feed exceeded the redirect policy.');

    return;
  });

  it('rejects error statuses, oversized feeds, and html pages', async () => {
    respondWith([fakeResponse(500, {}, undefined)]);

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS provider returned HTTP 500.');

    respondWith([fakeResponse(200, { 'content-length': '2000000' }, undefined)]);

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS response exceeded the one-mebibyte limit.');

    respondWith([fakeResponse(200, { 'content-type': 'text/html; charset=utf-8' }, '<html></html>')]);

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS provider returned HTML instead of a feed document.');

    expect(mocks['enqueueRssItems']).not.toHaveBeenCalled();

    return;
  });

  it('refuses a feed whose host resolves to a private or missing address', async () => {
    mocks['lookup'].mockResolvedValueOnce([{
      address: '10.0.0.8',
      family: 4,
    }]).mockResolvedValueOnce([]);

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS destination DNS resolved to a blocked network address.');

    await expect(processRssFetchJob(createJob({}), pool)).rejects.toThrow('RSS destination DNS resolved to a blocked network address.');

    expect(mocks['request']).not.toHaveBeenCalled();

    return;
  });

  it('posts redirected item links and drops items whose redirect check fails', async () => {
    mocks['getRssFeedCursor'].mockResolvedValue({
      etag: undefined,
      initialized: true,
      lastModified: undefined,
      seenItems: [
        identifierOf('seen'),
        identifierOf('offsite'),
      ],
    });

    respondWith([
      fakeResponse(200, {}, [
        '<?xml version="1.0"?>',
        '<rss version="2.0"><channel>',
        '<item><title>Short link</title><link>https://example.com/news/short</link><guid>short</guid></item>',
        '<item><title>Broken link</title><link>https://example.com/news/broken</link><guid>broken</guid></item>',
        '</channel></rss>',
      ].join('')),
      new Error('socket hang up'),
      fakeResponse(302, { location: 'https://example.com/news/full-story' }, undefined),
      fakeResponse(200, {}, undefined),
    ]);

    await processRssFetchJob(createJob({ followRedirects: true }), pool);

    expect(mocks['enqueueRssItems'].mock.calls[0]![7]).toEqual([expect.objectContaining({
      payload: expect.objectContaining({
        content: 'Short link https://example.com/news/full-story',
      }),
    })]);

    expect(mocks['writeLog']).toHaveBeenCalledWith('warn', 'worker', 'rss_item_redirect_failed', expect.objectContaining({
      error: 'socket hang up',
      itemIdentifier: identifierOf('broken'),
    }));

    return;
  });

  return;
});
