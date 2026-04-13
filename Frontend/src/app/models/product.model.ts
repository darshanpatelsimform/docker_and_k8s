export interface Product {
  id: string;
  name: string;
  price: string;
  description: string;
}

export interface ProductPayload {
  name: string;
  price: number;
  description?: string;
}
