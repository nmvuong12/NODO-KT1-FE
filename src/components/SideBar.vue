<template>
  <div>
    <el-menu
      :default-active="activeIndex"
      class="el-menu-vertical-demo my-sidebar"
      @select="handleSelect"
    >
      <el-menu-item index="1">
        <span>Danh mục</span>
      </el-menu-item>
      <el-menu-item index="2">
        <span>Sản phẩm</span>
      </el-menu-item>
    </el-menu>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const activeIndex = ref("");
const handleSelect = (key, keyPath) => {
  activeIndex.value = key;
  console.log("Selected:", key, keyPath);
  if (key === "1") router.push("/categories");
  else if (key === "2") router.push("/products");
};
</script>

<style scoped>
.my-sidebar {
  position: fixed;
  top: 60px;
  left: 0;
  bottom: 0;
  z-index: 100;
  width: 230px;
  height: calc(100vh - 60px);
  border-right: 1px solid #eee;
}
.my-sidebar:hover {
  overflow: auto;
}
/* Ghi đè style mặc định của Element Plus */
.my-sidebar .el-menu-item.is-active {
  background-color: #55a4ff !important; /* Màu nền khi được chọn */
  color: #f5f5f5 !important; /* Màu chữ khi được chọn */
}

/* Tùy chỉnh hover nếu cần */
.my-sidebar .el-menu-item:hover {
  background-color: #b3d6ff !important;
}
</style>
