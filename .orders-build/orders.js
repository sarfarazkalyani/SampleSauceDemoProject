function element(selector) {
    let match = document.querySelector(selector);
    if (!match)
        throw new Error('Missing orders page element: ' + selector);
    return match;
}
let list = element('section');
let status = element('[role="status"]');
let alert = element('[role="alert"]');
let retry = element('#retry');
let orderId = new URL(location.href).searchParams.get('order');
let url = orderId ? '/api/orders/' + encodeURIComponent(orderId) : '/api/orders';
function append(parent, tag, text) {
    let element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
}
function showError(message) {
    alert.textContent = message;
    alert.hidden = false;
}
function renderOrder(order) {
    let card = document.createElement('article');
    append(card, 'h2', 'Order ' + order.id);
    append(card, 'p', 'Status: ' + order.status);
    let items = document.createElement('ul');
    card.append(items);
    for (let item of order.items)
        append(items, 'li', item.name + ' × ' + item.quantity);
    append(card, 'p', 'Total: $' + (order.total / 100).toFixed(2));
    if (order.status === 'pending') {
        let cancel = append(card, 'button', 'Cancel order');
        cancel.onclick = async () => {
            cancel.disabled = true;
            alert.hidden = true;
            try {
                let response = await fetch('/api/orders/' + order.id, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: 'cancelled' }),
                });
                if (!response.ok)
                    throw new Error('Cancellation failed');
                let cancelled = await response.json();
                card.replaceWith(renderOrder(cancelled));
            }
            catch {
                cancel.disabled = false;
                showError('Could not cancel the order.');
            }
        };
    }
    let receipt = append(card, 'button', 'View receipt');
    receipt.onclick = () => {
        let frame = document.createElement('iframe');
        frame.title = 'Receipt preview';
        frame.src = '/api/orders/' + order.id + '/receipt';
        card.append(frame);
        receipt.disabled = true;
    };
    return card;
}
async function loadOrders() {
    status.textContent = 'Loading orders…';
    alert.hidden = true;
    retry.hidden = true;
    list.replaceChildren();
    try {
        let response = await fetch(url);
        if (!response.ok)
            throw new Error('Order lookup failed');
        let orders;
        if (orderId) {
            orders = [await response.json()];
        }
        else {
            let body = await response.json();
            orders = body.orders;
        }
        list.append(...orders.map(renderOrder));
        status.textContent = orders.length ? '' : 'No orders found.';
    }
    catch {
        status.textContent = '';
        showError('Could not load orders.');
        retry.hidden = false;
    }
}
retry.onclick = loadOrders;
await loadOrders();
export {};
