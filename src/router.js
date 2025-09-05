import { createRouter, createWebHistory } from "vue-router";
import categoryView from "./view/categories/categoryView.vue";
import productView from "./view/products/productView.vue";

import categoryCreateAndEditView from "./view/categories/categoryCreateAndEditView.vue";
import categoryDetailView from "./view/categories/categoryDetailView.vue";

import productCreateAndEditView from "./view/products/productCreateAndEditView.vue";
import productDetailView from "./view/products/productDetailView.vue";

const routes = [
  { path: "/categories", component: categoryView },
  { path: "/categories/add", component: categoryCreateAndEditView },
  { path: "/categories/edit/:id", component: categoryCreateAndEditView },
  { path: "/categories/detail/:id", component: categoryDetailView },
  { path: "/products", component: productView },
  { path: "/products/add", component: productCreateAndEditView },
  { path: "/products/edit/:id", component: productCreateAndEditView },
  { path: "/products/detail/:id", component: productDetailView },
];
const router = createRouter({
  history: createWebHistory(),
  routes,
});
export default router;
