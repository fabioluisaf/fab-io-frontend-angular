function backend(target, prefix) {
  return {
    target,
    pathRewrite: { [`^${prefix}`]: '' },
    changeOrigin: true,
    configure(proxy) {
      proxy.on('error', (error, _request, response) => {
        console.error('Backend proxy connection failed:', error.message);
        if ('writeHead' in response && !response.headersSent) {
          response.writeHead(503, { 'Content-Type': 'application/json' });
          response.end(JSON.stringify({ message: 'Backend indisponivel.' }));
        }
      });
    },
  };
}

module.exports = {
  '/api/alongamentos': backend('http://localhost:8081', '/api/alongamentos'),
  '/api/abastecimentos': backend('http://localhost:8083', '/api/abastecimentos'),
  '/api': backend('http://localhost:8080', '/api'),
};
