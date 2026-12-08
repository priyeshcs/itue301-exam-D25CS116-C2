module.exports = function requestLogger(req, res, next) {
  const path = req.path;
  const startedAt = performance.now();
  res.on('finish', () => {
    const elapsed = (performance.now() - startedAt).toFixed(2);
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${elapsed} ms]`);
  });
  next();
};
