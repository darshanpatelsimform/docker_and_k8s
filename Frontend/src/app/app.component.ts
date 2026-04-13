import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductsService } from './services/products.service';
import { Product, ProductPayload } from './models/product.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  products: Product[] = [];
  loading = false;

  form: ProductPayload & { name: string } = { name: '', price: 0, description: '' };
  editId: string | null = null;
  submitting = false;

  toast: { message: string; type: string; visible: boolean } = { message: '', type: 'success', visible: false };
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private productsService: ProductsService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.productsService.getAll().subscribe({
      next: (data) => { this.products = data; this.loading = false; },
      error: (err) => {
        this.loading = false;
        this.showToast(err.error?.error || 'Failed to load products', 'error');
      }
    });
  }

  onSubmit(): void {
    if (this.submitting) return;
    this.submitting = true;
    const payload: ProductPayload = {
      name: this.form.name.trim(),
      price: this.form.price,
      description: this.form.description?.trim() ?? ''
    };

    if (this.editId) {
      this.productsService.update(this.editId, payload).subscribe({
        next: (p) => {
          this.showToast(`"${p.name}" updated successfully`);
          this.cancelEdit();
          this.loadProducts();
          this.submitting = false;
        },
        error: (err) => {
          this.showToast(err.error?.error || 'Update failed', 'error');
          this.submitting = false;
        }
      });
    } else {
      this.productsService.create(payload).subscribe({
        next: (p) => {
          this.showToast(`"${p.name}" added successfully`);
          this.resetForm();
          this.loadProducts();
          this.submitting = false;
        },
        error: (err) => {
          this.showToast(err.error?.error || 'Add failed', 'error');
          this.submitting = false;
        }
      });
    }
  }

  startEdit(product: Product): void {
    this.editId = product.id;
    this.form = { name: product.name, price: parseFloat(product.price), description: product.description };
  }

  cancelEdit(): void {
    this.editId = null;
    this.resetForm();
  }

  deleteProduct(product: Product): void {
    if (!confirm(`Delete "${product.name}"?`)) return;
    this.productsService.delete(product.id).subscribe({
      next: () => { this.showToast('Product deleted'); this.loadProducts(); },
      error: (err) => this.showToast(err.error?.error || 'Delete failed', 'error')
    });
  }

  showToast(message: string, type = 'success'): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast = { message, type, visible: true };
    this.toastTimer = setTimeout(() => { this.toast.visible = false; }, 3500);
  }

  private resetForm(): void {
    this.form = { name: '', price: 0, description: '' };
  }

  get formTitle(): string { return this.editId ? 'Edit Product' : 'Add Product'; }
  get submitLabel(): string { return this.editId ? 'Save Changes' : 'Add Product'; }
}
