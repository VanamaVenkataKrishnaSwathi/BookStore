# BookStore Client

The React 19 and Vite frontend for the BookStore application. The client includes the customer storefront and checkout, administrator catalog/order management, the seller workspace, and the delivery-boy dashboard.

## Development

```bash
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` requests to the Express server at `http://localhost:5000`. Set `VITE_API_URL` only when the API is hosted at another URL.

## Validation

```bash
npm run lint
npm run build
```

See the project [README](../README.md) for MongoDB setup, roles, server scripts, and API modules.
