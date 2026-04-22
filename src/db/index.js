import pg from 'pg'
import { config } from '../config.js'

const { Pool } = pg

const pool = new Pool({ connectionString: config.databaseUrl })

pool.on('error', (err) => {
  console.error('Unexpected DB pool error:', err)
})

export async function query(sql, params) {
  const client = await pool.connect()
  try {
    return await client.query(sql, params)
  } finally {
    client.release()
  }
}

export async function transaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export default pool
