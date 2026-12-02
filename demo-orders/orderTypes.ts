export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface OrderItem extends OrderItemInput {
  name: string;
  unitPrice: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'cancelled';
}

export interface OrderList {
  orders: Order[];
}
