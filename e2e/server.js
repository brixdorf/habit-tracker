// The real server on an empty in-memory database, with a clock that the tests can move.
import bcrypt from 'bcryptjs';
import express from 'express';

process.env.NODE_ENV = 'test';
process.env.AUTH_USERNAME = 'romit';
process.env.AUTH_PASSWORD_HASH = bcrypt.hashSync('secret', 4);

const RealDate = Date;
let offset = 0;
globalThis.Date = class extends RealDate {
  constructor(...args) {
    super(...(args.length ? args : [RealDate.now() + offset]));
  }
  static now() {
    return RealDate.now() + offset;
  }
};

const { createApp } = await import('../server/src/app.js');
const app = express();
app.post('/test/clock/:now', (req, res) => {
  offset = RealDate.parse(req.params.now) - RealDate.now();
  res.end();
});
app.use(createApp());
app.listen(process.argv[2]);
