<template>
  <div>
    <el-table :data="filteredData" class="my-table">
      <!-- Các cột thông thường -->
      <el-table-column
        v-for="column in columns"
        :key="column.prop"
        :label="column.label"
        :prop="column.prop"
        :width="column.prop === 'stt' ? 60 : null"
      >
        <template #default="scope">
          <slot
            :name="column.slotName || 'default'"
            :row="scope.row"
            :prop="column.prop"
            :index="scope.$index"
          >
            {{ scope.row[column.prop] }}
          </slot>
        </template>
      </el-table-column>

      <!-- Cột actions -->
      <el-table-column align="center" width="220">
        <template #header>
          <el-input
            :model-value="searchQuery"
            size="medium"
            placeholder="Nhập từ khóa"
            @input="$emit('update:searchQuery', $event)"
          />
        </template>
        <template #default="scope">
          <slot name="actions" :row="scope.row"></slot>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        background
        layout="prev, pager, next, jumper"
        :current-page="pagination.currentPage + 1"
        :page-size="pagination.pageSize"
        :total="pagination.totalElements"
        @current-change="$emit('page-change', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, defineProps, defineEmits } from "vue";

const props = defineProps({
  data: { type: Array, required: true },
  columns: { type: Array, required: true },
  pagination: { type: Object, required: true },
  searchQuery: { type: String, default: "" },
});
defineEmits(["page-change", "update:searchQuery"]);

// Lọc dữ liệu tại chỗ nếu có từ khóa tìm kiếm
const filteredData = computed(() => {
  if (!props.searchQuery) {
    return props.data;
  }
  return props.data.filter((item) =>
    props.columns.some((column) =>
      String(item[column.prop])
        .toLowerCase()
        .includes(props.searchQuery.toLowerCase())
    )
  );
});
</script>

<style scoped>
.my-table {
  width: 100%;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>
