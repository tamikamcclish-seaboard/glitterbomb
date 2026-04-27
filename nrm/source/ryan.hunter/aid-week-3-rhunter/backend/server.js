const express = require('express');
const cors = require('cors');
const farmsRouter = require('./routes/farms');
const suppliesRouter = require('./routes/supplies');
const ordersRouter = require('./routes/orders');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/api/farms', farmsRouter);
app.use('/api/supplies', suppliesRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
