import { readFileSync } from 'node:fs';

import {
  describe,
  expect,
  it,
} from 'vitest';

import novaConfigJson from '../nova.config.json' with { type: 'json' };
import packageJson from '../package.json' with { type: 'json' };
import manifestJson from '../packages/docker/manifest.json' with { type: 'json' };
import dockerPackageJson from '../packages/docker/package.json' with { type: 'json' };

/**
 * Docker Architecture - Repository Appliance.
 *
 * Protects the one-image root contract and the private native s6 assembly.
 * Runtime details stay regression-tested independently from application code.
 *
 * @since 0.0.0
 */
describe('repository appliance', () => {
  it('keeps Docker entrypoints at the root and assembly internals private', () => {
    expect(dockerPackageJson['private']).toBe(true);

    expect(packageJson['scripts']['deploy:container']).toBe('docker compose up --build --detach');

    return;
  });

  it('preserves one native s6 service graph', () => {
    expect(manifestJson['services'].map((service) => service['name'])).toEqual([
      'bot',
      'migrate',
      'postgres',
      'prepare-postgres',
      'prepare-state',
      'web',
      'worker',
    ]);

    expect(manifestJson['workspaces'].map((workspace) => workspace['path'])).toEqual(['apps/bot']);

    expect(manifestJson['workspaces'][0]!['runtimePaths']).toEqual([]);

    expect(manifestJson['workspaces'][0]!['packageName']).toBe('discord-stonker-bot-app-bot');

    expect(manifestJson['workspaces'][0]!['sources']).toContain('src');

    expect(manifestJson['services'].find((service) => service['name'] === 'web')!['port']).toBe(22604);

    expect(manifestJson['runtime']['copies'].filter((copy) => copy['source'].startsWith('apps/bot/')).map((copy) => copy['destination'])).toEqual([
      './apps/bot/examples',
      './apps/bot/migrations',
    ]);

    expect(manifestJson['services'].find((service) => service['name'] === 'postgres')!['command']).toContain('-D "$'.concat('{NOVA_DATABASE_DIRECTORY}"'));

    expect(manifestJson['services'].every((service) => service['runAsRoot'] === false)).toBe(true);

    expect(manifestJson['services'].filter((service) => service['critical']).map((service) => service['name'])).toEqual([
      'postgres',
      'web',
      'worker',
    ]);

    expect(manifestJson['services'].filter((service) => service['requiredForHealth']).map((service) => service['name'])).toEqual([
      'bot',
      'postgres',
      'web',
      'worker',
    ]);

    expect(manifestJson['services'].find((service) => service['name'] === 'prepare-state')!['command']).toBe('/usr/local/libexec/discord-stonker-bot/prepare-state');

    expect(manifestJson['services'].find((service) => service['name'] === 'migrate')!['command']).toBe('/usr/local/libexec/discord-stonker-bot/migrate');

    expect(manifestJson['services'].find((service) => service['name'] === 'migrate')!['dependencies']).toEqual(['postgres']);

    expect(manifestJson['services'].find((service) => service['name'] === 'prepare-postgres')!['command']).toBe('/usr/local/libexec/discord-stonker-bot/prepare-postgres');

    expect(manifestJson['services'].find((service) => service['name'] === 'prepare-postgres')!['dependencies']).toEqual(['prepare-state']);

    return;
  });

  it('configures health, state environment, and writable paths in the Docker manifest', () => {
    expect(manifestJson['networkMode']).toBe('host');

    expect(manifestJson['healthPath']).toBe('/health');

    expect(manifestJson['stateEnvironment']).toBe('DATA_DIRECTORY');

    expect(manifestJson['services'].flatMap((service) => service['writablePaths'])).toEqual(['/tmp/postgresql']);

    return;
  });

  it('keeps PostgreSQL on its Unix socket without a password', () => {
    expect(manifestJson['services'].find((service) => service['name'] === 'postgres')!['command']).toContain('-c "listen_addresses="');

    expect(manifestJson['services'].find((service) => service['name'] === 'postgres')!['command']).toContain('-c "hba_file=/etc/discord-stonker-bot/pg_hba.conf"');

    expect(readFileSync(new URL('../packages/docker/project/etc/discord-stonker-bot/pg_hba.conf', import.meta.url), 'utf8').split('\n').filter((hbaLine) => hbaLine !== '' && hbaLine.startsWith('#') === false)).toEqual(['local all all trust']);

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/prepare-postgres', import.meta.url), 'utf8')).not.toContain('--pwfile');

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/migrate', import.meta.url), 'utf8')).toContain('ALTER ROLE CURRENT_USER WITH PASSWORD NULL;');

    expect('POSTGRES_PORT' in manifestJson['compose']['environment']).toBe(false);

    return;
  });

  it('migrates the legacy database and key', () => {
    expect(manifestJson['legacyStatePaths']).toEqual([
      'database',
      'keys/installation.key',
      'postgres',
      'secrets/credential.key',
    ]);

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/prepare-state', import.meta.url), 'utf8')).toContain('legacy_database_directory="$'.concat('{state_directory}/postgres"'));

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/prepare-state', import.meta.url), 'utf8')).toContain('legacy_key_file="$'.concat('{state_directory}/secrets/credential.key"'));

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/prepare-state', import.meta.url), 'utf8')).toContain('Refusing to overwrite PostgreSQL state');

    expect(readFileSync(new URL('../packages/docker/project/usr/local/libexec/discord-stonker-bot/prepare-state', import.meta.url), 'utf8')).toContain('Refusing to overwrite the installation key');

    return;
  });

  it('publishes the root image to Docker Hub and GHCR', () => {
    expect(novaConfigJson['dockerHub']).toEqual(expect.objectContaining({
      namespace: 'mrjackyliang',
      repository: 'discord-stonker-bot',
    }));

    expect(novaConfigJson['workflows'][2]!['deploy']).toEqual(expect.arrayContaining([
      expect.objectContaining({
        path: './',
        to: 'docker-hub',
      }),
      expect.objectContaining({
        path: './',
        to: 'ghcr',
        with: {
          IMAGE_REPOSITORY: 'discord-stonker-bot',
        },
      }),
    ]));

    return;
  });

  return;
});
