// client/src/API.js 

import dayjs from 'dayjs';

const BASE_URL = 'http://localhost:3001/api';

/**
 * Funzione helper per gestire le risposte del server.
 */
async function handleResponse(response) {
    if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Invalid or non-JSON server response' }));
        throw new Error(err.error || `Request failed with status ${response.status}`);
    }

    if (response.status === 204) {
        return null;
    }
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
        return response.json();
    }
    return null;
}
// APIs
async function getIngredients() {
    const response = await fetch(`${BASE_URL}/ingredients`);
    return handleResponse(response);
}

async function getDishes() {
    const response = await fetch(`${BASE_URL}/dishes`);
    return handleResponse(response);
}

async function login(credentials) {
    const response = await fetch(`${BASE_URL}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
        credentials: 'include' 
    });
    return handleResponse(response);
}

async function logout() {
    const response = await fetch(`${BASE_URL}/sessions/current`, { method: 'DELETE', credentials: 'include' });
    return handleResponse(response); 
}

async function getUserInfo() {
    try {
        const response = await fetch(`${BASE_URL}/sessions/current`, { credentials: 'include' });
        return await handleResponse(response);
    } catch (error) {
        return undefined;
    }
}

async function verifyTotp(code) {
    const response = await fetch(`${BASE_URL}/sessions/totp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }), // sintassi abbreviata per { code: code }
        credentials: 'include'
    });
    return handleResponse(response);
}

// --- Functions for orders ---
// credential include to verify isloggedIN
async function getOrders() {
    const response = await fetch(`${BASE_URL}/orders`, { credentials: 'include' });
    const orders = await handleResponse(response);
    return orders.map(o => ({ ...o, date: dayjs(o.date) }));
}

async function getOrderDetails(orderId) {
    const response = await fetch(`${BASE_URL}/orders/${orderId}`, { credentials: 'include' });
    const order = await handleResponse(response);
    if (order) {
        return { ...order, date: dayjs(order.date) };
    }
    return null;
}

async function createOrder(order) {
    const response = await fetch(`${BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
        credentials: 'include'
    });
    return handleResponse(response);
}

async function deleteOrder(orderId) {
    const response = await fetch(`${BASE_URL}/orders/${orderId}`, {
        method: 'DELETE',
        credentials: 'include'
    });
    return handleResponse(response);
}


const API = {
    getIngredients,
    getDishes,
    login,
    logout,
    getUserInfo,
    verifyTotp,
    getOrders,
    getOrderDetails,
    createOrder,
    deleteOrder,
};

export default API;