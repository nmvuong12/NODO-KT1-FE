<template>
  <div class="main-layout">
    <header-app></header-app>
    <div class="content-container">
      <side-bar></side-bar>
      <router-view></router-view>
    </div>
  </div>
</template>

<script setup>
import HeaderApp from "./components/HeaderApp.vue";
import SideBar from "./components/SideBar.vue";
</script>

<style>
/* Layout tổng */
.main-layout {
  display: flex;
  flex-direction: column; /* Sắp xếp các thành phần theo chiều dọc */
  height: 100vh;
}

/* Container chứa Sidebar và Table */
.content-container {
  display: flex;
  flex: 1; /* Chiếm hết không gian còn lại */
  margin-top: 50px; /* Đảm bảo không bị che khuất bởi header */
  width: 100%;
  height: calc(100vh - 60px); /* Chiều cao đầy đủ trừ header */
}
</style>
