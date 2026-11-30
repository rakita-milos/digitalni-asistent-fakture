import { describe, expect, it } from 'vitest';

import { bullConnection } from './bull-connection';

describe('bullConnection', () => {
  it('lokalni redis bez TLS-a', () => {
    expect(bullConnection('redis://localhost:6379')).toEqual({
      host: 'localhost',
      port: 6379,
    });
  });

  it('čita bazu iz putanje', () => {
    expect(bullConnection('redis://localhost:6379/2')).toEqual({
      host: 'localhost',
      port: 6379,
      db: 2,
    });
  });

  it('rediss:// uključuje TLS i username (Upstash/Redis Cloud)', () => {
    expect(bullConnection('rediss://default:tajna@redis.example.com:6379')).toEqual({
      host: 'redis.example.com',
      port: 6379,
      username: 'default',
      password: 'tajna',
      tls: {},
    });
  });

  it('stariji zapis sa samo passwordom nema username', () => {
    const connection = bullConnection('redis://:tajna@redis.example.com:6380');

    expect(connection.username).toBeUndefined();
    expect(connection.password).toBe('tajna');
    expect(connection.port).toBe(6380);
    expect(connection.tls).toBeUndefined();
  });

  it('dekodira procenat u lozinci', () => {
    expect(bullConnection('redis://:p%40ss@host:6379').password).toBe('p@ss');
  });
});
