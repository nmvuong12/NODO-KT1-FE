<template>
  <div>
    <el-table :data="tableData">
      <el-table-column label="ID" prop="id" />
      <el-table-column label="Tên" prop="name" />
    </el-table>

    <el-pagination
      background
      layout="prev, pager, next, jumper"
      :current-page="currentPage"
      :page-size="pageSize"
      :total="total"
      @current-change="onPageChange"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import axios from "axios";

const tableData = ref([]);
const total = ref(0);
const pageSize = ref(10);
const currentPage = ref(1);

// gọi API server khi đổi trang
async function fetchData(page = 1) {
  const res = await axios.get("/api/products", {
    params: { page, size: pageSize.value },
  });
  tableData.value = res.data.items;
  total.value = res.data.total;
  currentPage.value = page;
}

function onPageChange(page) {
  fetchData(page);
}
onMounted(() => fetchData(currentPage.value));
</script>
