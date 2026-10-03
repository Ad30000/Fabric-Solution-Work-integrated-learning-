import { Product } from '../types';

export const mockProducts: Product[] = [
  // Fabrics
  {
    id: '1',
    name: 'Premium Velvet Fabric',
    price: 299.99,
    salePrice: 249.99,
    onSale: true,
    description: 'Luxurious velvet fabric perfect for upholstery. Rich texture and deep colors.',
    category: 'fabrics',
    image: 'https://images.unsplash.com/photo-1738722637047-140c76ff3bba?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx2ZWx2ZXQlMjBmYWJyaWMlMjBsdXh1cnklMjByZWR8ZW58MXx8fHwxNzc2MzUwMzg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 45,
    featured: true
  },
  {
    id: '2',
    name: 'Cotton Canvas Fabric',
    price: 159.99,
    description: 'Durable cotton canvas fabric ideal for heavy-duty upholstery projects.',
    category: 'fabrics',
    image: 'https://images.unsplash.com/photo-1733145857366-fc99411080b8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3R0b24lMjBmYWJyaWMlMjB3aGl0ZSUyMHRleHR1cmV8ZW58MXx8fHwxNzc2MzUwMzg2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 30,
    featured: true
  },
  {
    id: '3',
    name: 'Designer Pattern Fabric',
    price: 189.99,
    description: 'Beautiful patterned fabric with red accents, perfect for modern furniture.',
    category: 'fabrics',
    image: 'https://images.unsplash.com/photo-1731275539163-09b8e4f7cac2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmYWJyaWMlMjB0ZXh0aWxlJTIwcmVkJTIwcGF0dGVybnN8ZW58MXx8fHwxNzc2MzUwMzg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 22
  },
  {
    id: '4',
    name: 'Multi-Color Textile Bundle',
    price: 449.99,
    description: 'Assorted textile fabrics in various colors, perfect for diverse projects.',
    category: 'fabrics',
    image: 'https://images.unsplash.com/photo-1771128264920-a06ef7462da7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmYWJyaWMlMjBzdG9yZSUyMHRleHRpbGVzJTIwY29sb3JmdWx8ZW58MXx8fHwxNzc2MzUwMzg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 15
  },
  
  // Genuine Leather
  {
    id: '5',
    name: 'Premium Brown Leather',
    price: 899.99,
    description: 'Top-grain genuine leather with rich brown color. Perfect for luxury furniture.',
    category: 'leather',
    image: 'https://images.unsplash.com/photo-1741086154510-522e68f76933?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW51aW5lJTIwbGVhdGhlciUyMGJyb3duJTIwdGV4dHVyZXxlbnwxfHx8fDE3NzYzNTAzODR8MA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 18,
    featured: true
  },
  {
    id: '6',
    name: 'Black Leather Hide',
    price: 799.99,
    salePrice: 699.99,
    onSale: true,
    description: 'Full-grain black leather hide, excellent for professional upholstery work.',
    category: 'leather',
    image: 'https://images.unsplash.com/photo-1764065339829-b2bba9ca509c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxibGFjayUyMGxlYXRoZXIlMjB0ZXh0dXJlJTIwY2xvc2V8ZW58MXx8fHwxNzc2MzUwMzg2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 12
  },
  {
    id: '7',
    name: 'Leather Craft Pieces',
    price: 349.99,
    description: 'Assorted leather pieces ideal for smaller projects and repairs.',
    category: 'leather',
    image: 'https://images.unsplash.com/photo-1627685965893-a2420e23d1e4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsZWF0aGVyJTIwY3JhZnQlMjBicm93bnxlbnwxfHx8fDE3NzYzNTAzODZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 25
  },
  
  // Staples & Fasteners
  {
    id: '8',
    name: 'Heavy-Duty Staples - 5000 Pack',
    price: 89.99,
    description: 'Professional-grade staples for upholstery work. 5000 pieces per box.',
    category: 'staples',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 100,
    featured: true
  },
  {
    id: '9',
    name: 'Decorative Tacks Set',
    price: 45.99,
    description: 'Chrome-finish decorative tacks for upholstery finishing. Set of 100.',
    category: 'staples',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 75
  },
  {
    id: '10',
    name: 'Upholstery Nails - Gold Finish',
    price: 59.99,
    description: 'Premium gold-finish upholstery nails for elegant finishing.',
    category: 'staples',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 60
  },
  
  // Upholstery Tools
  {
    id: '11',
    name: 'Professional Staple Gun',
    price: 399.99,
    description: 'Heavy-duty electric staple gun for professional upholstery work.',
    category: 'tools',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 20
  },
  {
    id: '12',
    name: 'Upholstery Needle Set',
    price: 79.99,
    description: 'Complete set of curved and straight needles for all upholstery needs.',
    category: 'tools',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 35
  },
  {
    id: '13',
    name: 'Fabric Cutting Shears',
    price: 129.99,
    description: '10-inch professional fabric scissors with ergonomic handles.',
    category: 'tools',
    image: 'https://images.unsplash.com/photo-1596213812335-ac67c2d653d4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cGhvbHN0ZXJ5JTIwdG9vbHMlMjBzdGFwbGVzfGVufDF8fHx8MTc3NjM1MDM4NHww&ixlib=rb-4.1.0&q=80&w=1080',
    stock: 28
  }
];
