import dotenv from 'dotenv';
import app from './app.js';
import { checkDBConnection } from './db/index.js';

dotenv.config({
  path: '../.env',
});

const PORT = process.env.PORT || 3000;

await checkDBConnection();

app.listen(PORT, () => {
  console.log(`server is running on PORT: ${PORT}`);
});
