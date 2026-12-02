import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
let orderPage = await readFile(new URL('../demo-orders/orders.html', import.meta.url));
let browserScript = await readFile(new URL('./orders.js', import.meta.url));
let orders = new Map();
let catalog = new Map([
    ['backpack', { name: 'Backpack', unitPrice: 2999 }],
    ['bottle', { name: 'Water Bottle', unitPrice: 999 }],
]);
function json(response, status, body) {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(body));
}
async function readJson(request) {
    let body = '';
    request.setEncoding('utf8');
    for await (let chunk of request) {
        body += chunk;
        if (body.length > 16_384)
            throw new Error('Request body is too large');
    }
    return JSON.parse(body);
}
function orderItems(items) {
    if (!Array.isArray(items) || items.length === 0 || items.length > 100)
        return null;
    let lines = [];
    for (let item of items) {
        if (!item || typeof item !== 'object' || !('productId' in item) || !('quantity' in item)) {
            return null;
        }
        let { productId, quantity } = item;
        if (typeof productId !== 'string' || typeof quantity !== 'number')
            return null;
        let product = catalog.get(productId);
        if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            return null;
        }
        lines.push({ productId, ...product, quantity });
    }
    return lines;
}
async function handle(request, response) {
    let { pathname, searchParams } = new URL(request.url ?? '', 'http://127.0.0.1');
    let { method } = request;
    if (method === 'GET' && (pathname === '/' || pathname === '/orders')) {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return response.end(orderPage);
    }
    if (pathname === '/orders.js' && method === 'GET') {
        response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        return response.end(browserScript);
    }
    if (pathname === '/api/orders' && method === 'GET') {
        let status = searchParams.get('status');
        return json(response, 200, { orders: [...orders.values()].filter(order => !status || order.status === status) });
    }
    if (pathname === '/api/orders' && method === 'POST') {
        let body = await readJson(request).catch(() => null);
        let items = orderItems(body && typeof body === 'object' && 'items' in body ? body.items : undefined);
        if (!items)
            return json(response, 400, { code: 'INVALID_ITEMS' });
        let total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        let order = { id: randomUUID(), items, total, status: 'pending' };
        orders.set(order.id, order);
        return json(response, 201, order);
    }
    let match = pathname.match(/^\/api\/orders\/([\w-]+)(\/receipt)?$/);
    let order = match && orders.get(match[1]);
    if (!match || !order)
        return json(response, 404, { code: 'ORDER_NOT_FOUND' });
    if (method === 'GET' && match[2]) {
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        let lines = order.items.map(item => `<li>${item.name} × ${item.quantity}</li>`).join('');
        return response.end(`<!doctype html><html lang="en"><title>Receipt</title>
      <h1>Receipt</h1><p>Order ${order.id}</p><ul>${lines}</ul>
      <p>Total: $${(order.total / 100).toFixed(2)}</p></html>`);
    }
    if (method === 'GET')
        return json(response, 200, order);
    if (method === 'DELETE') {
        orders.delete(order.id);
        response.writeHead(204);
        return response.end();
    }
    if (method === 'PATCH' && !match[2]) {
        let body = await readJson(request).catch(() => null);
        if (!body || typeof body !== 'object' || !('status' in body) || body.status !== 'cancelled') {
            return json(response, 400, { code: 'INVALID_STATUS' });
        }
        order.status = 'cancelled';
        return json(response, 200, order);
    }
    return json(response, 405, { code: 'METHOD_NOT_ALLOWED' });
}
createServer((request, response) => {
    handle(request, response).catch(error => {
        console.error(error);
        if (response.headersSent)
            response.destroy();
        else
            json(response, 500, { code: 'INTERNAL_ERROR' });
    });
}).listen(4317, '127.0.0.1');
