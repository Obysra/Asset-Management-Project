require('dotenv').config();
const sql = require('mssql');

const dbConfig = {
    server: process.env.DB_SERVER,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

const poolPromise = new sql.ConnectionPool(dbConfig)
    .connect()
    .then(pool => {
        console.log('✔ Veritabanı bağlantısı başarılı.');
        return pool;
    })
    .catch(err => {
        console.error('✘ Veritabanı bağlantı hatası:', err);
    });

module.exports = {
    sql,
    poolPromise
};
