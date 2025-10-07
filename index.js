require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const validarRouter = require('./routes/validar');

const app = express();

const pool = require('./db');

pool.query('SELECT NOW()')
  .then(res => console.log('✅ Conexión DB exitosa:', res.rows[0].now))
  .catch(err => console.error('❌ Error DB:', err.message));

// Middlewares
app.use(helmet());
app.use(morgan('combined'));
app.use(cors());
app.use(express.json());

// Ruta raíz de prueba
app.get('/', (req, res) => res.json({ ok: true, service: 'api-cedulas' }));

// Rutas de validación
app.use('/api/validar', validarRouter);

// Ruta opcional GET para probar en navegador
app.get('/api/validar/:cedula', async (req, res) => {
  const { cedula } = req.params;
  if (!cedula || !/^[0-9]{5,20}$/.test(cedula)) {
    return res.status(400).json({ error: 'FormatoInvalido' });
  }
  try {
    const { rows } = await require('./db').query(
      'SELECT "Premio" FROM public."CLIENTES_SORTE" WHERE "Identificacion" = $1',
      [cedula]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'CedulaNoRegistrada' });
    res.json({ cedula, premio: rows[0].Premio });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ErrorInterno', detalle: err.message });
  }
});

// Servidor
const PORT = process.env.PORT || 3101;
app.listen(PORT, () => console.log(`✅ API escuchando en el puerto ${PORT}`));
