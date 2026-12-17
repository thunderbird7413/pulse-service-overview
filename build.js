import { writeFileSync } from 'node:fs'
import { data } from './data.js'
writeFileSync('public/api/usage.json', JSON.stringify(data))
