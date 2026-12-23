
const bcrypt = require('bcrypt');

const password = '123123'; 
const hash = bcrypt.hashSync(password, 10);

console.log('Хеш пароля:', hash);

