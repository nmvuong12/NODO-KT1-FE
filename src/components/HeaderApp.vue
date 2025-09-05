<template>
  <el-header class="app-header">
    <h2>Quản Lý Sản Phẩm</h2>
  </el-header>
</template>

<script setup>
import { ElHeader } from "element-plus";
</script>

<style scoped>
.app-header {
  display: flex;
  position: fixed;
  top: 0; /* Cố định ở trên cùng */
  left: 0; /* Cố định ở mép trái */
  right: 0; /* Cố định ở mép phải */
  z-index: 1000; /* Đảm bảo header luôn ở trên cùng */
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ccc;
  padding: 0 20px;
  background-color: rgb(103, 182, 255);
}
</style>
