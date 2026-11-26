// Future integration boundary. Replace demo implementations with fetch calls to your backend.
export const api = {
 async getProducts(){ return (await import('../data/products.js')).products; },
 async createOrder(order){ return { ...order, createdAt:new Date().toISOString() }; },
 async signIn(credentials){ return { email:credentials.email, demo:true }; }
};
