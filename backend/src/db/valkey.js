const Redis = require('ioredis');

const client = new Redis({
  host: process.env.VALKEY_HOST || 'valkey',
  port: parseInt(process.env.VALKEY_PORT || '6379', 10),
  password: process.env.VALKEY_PASSWORD || undefined,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

client.on('connect', () => console.log('Connected to Valkey'));
client.on('error', (err) => console.error('Valkey error:', err.message));

module.exports = client;
