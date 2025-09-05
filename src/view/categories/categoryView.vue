<template>
  <div class="category-manager">
    <div class="filter-container" v-if="showFilter">
      <el-form :model="filterForm" label-width="120px">
        <div class="filter-columns">
          <!-- Cột trái -->
          <div class="left-column">
            <el-form-item label="Tên danh mục">
              <el-input
                v-model="filterForm.name"
                placeholder="Tên danh mục"
              ></el-input>
            </el-form-item>
            <el-form-item label="Từ ngày">
              <el-date-picker
                v-model="filterForm.from"
                type="date"
                placeholder="Chọn ngày"
              ></el-date-picker>
            </el-form-item>
          </div>
          <!-- Cột phải -->
          <div class="right-column">
            <el-form-item label="Mã danh mục">
              <el-input
                v-model="filterForm.categoryCode"
                placeholder="Mã danh mục"
              ></el-input>
            </el-form-item>
            <el-form-item label="Đến ngày">
              <el-date-picker
                v-model="filterForm.to"
                type="date"
                placeholder="Chọn ngày"
              ></el-date-picker>
            </el-form-item>
          </div>
        </div>

        <!-- Nút tìm kiếm & xuất file -->
        <div class="filter-buttons">
          <el-button type="primary" @click="onSearch">Tìm Kiếm</el-button>
          <el-button type="primary" @click="handleExport">Xuất File</el-button>
        </div>
      </el-form>
    </div>
    <div class="content-right">
      <el-button type="primary" @click="handleAddRecord"
        >Thêm bản ghi</el-button
      >
      <el-button type="primary" @click="showFilter = !showFilter">
        {{ showFilter ? "Ẩn bộ lọc" : "Hiển thị bộ lọc" }}
      </el-button>
    </div>

    <base-table
      :data="categories"
      :columns="categoryColumns"
      :pagination="pagination"
      :search-query="search"
      @update:searchQuery="search = $event"
      @page-change="onPageChange"
    >
      <template #stt="{ index }">
        {{ pagination.currentPage * pagination.pageSize + index + 1 }}
      </template>

      <template #image-cell="{ row }">
        <div v-if="row.images && row.images.length">
          <img
            v-for="img in row.images"
            :key="img.uuid"
            :src="img.base64"
            :alt="img.filename"
            style="
              width: 50px;
              height: 50px;
              margin-right: 5px;
              border-radius: 4px;
            "
          />
        </div>
        <span v-else>Không có ảnh</span>
      </template>

      <template #actions="{ row }">
        <el-button size="small" type="success" @click="handleDetail(row)">
          Xem
        </el-button>
        <el-button size="small" @click="handleEdit(row)"> Sửa </el-button>
        <el-button size="small" type="danger" @click="handleDelete(row)">
          Xóa
        </el-button>
      </template>
    </base-table>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from "vue";
import axios from "axios";
import BaseTable from "../../components/BaseTable.vue";
import { useRouter } from "vue-router";
import { ElMessageBox, ElMessage } from "element-plus";

const showFilter = ref(false);
const filterForm = reactive({
  name: "",
  categoryCode: "",
  from: null,
  to: null,
});

const search = ref("");
const categories = ref([]);
const pagination = reactive({
  currentPage: 1, // mặc định 1
  pageSize: 5,
  totalElements: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
});

// Định nghĩa các cột cho bảng
const categoryColumns = [
  // { label: "ID", prop: "id" },
  { label: "STT", prop: "stt", slotName: "stt" },
  { label: "Tên danh mục", prop: "name" },
  { label: "Mã danh mục", prop: "categoryCode" },
  { label: "Mô tả", prop: "description" },
  { label: "Hình ảnh", prop: "images", slotName: "image-cell" },
  { label: "Ngày tạo", prop: "createdDate" },
  { label: "Ngày cập nhật", prop: "modifiedDate" },
];

const router = useRouter();
async function fetchCategories() {
  try {
    const response = await axios.get("http://localhost:8080/api/categories", {
      params: {
        page: pagination.currentPage - 1,
        size: pagination.pageSize,
        // name: search.value,
      },
    });
    categories.value = response.data.data;
    Object.assign(pagination, response.data.pagination);
  } catch (error) {
    console.error(error);
  }
}

async function onSearch() {
  const params = {
    name: filterForm.name,
    code: filterForm.categoryCode,
    from: filterForm.from,
    to: filterForm.to,
    page: pagination.currentPage - 1,
    size: pagination.pageSize,
  };
  try {
    const response = await axios.get(
      "http://localhost:8080/api/categories/search",
      { params }
    );
    categories.value = response.data.data;
    Object.assign(pagination, response.data.pagination);
    console.log("Data: " + categories.value.base64);
    console.log("Pagination: " + pagination);
  } catch (error) {
    console.error(error);
  }
}

async function handleExport() {
  const params = {
    name: filterForm.name,
    code: filterForm.categoryCode,
    from: filterForm.from,
    to: filterForm.to,
  };
  try {
    const response = await axios.get(
      "http://localhost:8080/api/categories/export",
      {
        params,
        responseType: "blob", // quan trọng: nhận về dạng file
      }
    );

    // Tạo blob từ dữ liệu BE trả về
    const blob = new Blob([response.data], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    // Tạo link download ảo
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "categories.xlsx"); // tên file
    document.body.appendChild(link);
    link.click();

    // Dọn rác
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Lỗi khi xuất Excel:", error);
  }
}

// Hàm mới để xử lý việc thêm bản ghi
function handleAddRecord() {
  console.log("Thêm bản ghi mới");
  router.push("/categories/add");
}

function onPageChange(page) {
  pagination.currentPage = page;
  fetchCategories();
}

function handleEdit(row) {
  console.log("Sửa:", row);
  router.push("/categories/edit/" + row.id);
}

function handleDetail(row) {
  console.log("Chi tiết:", row);
  router.push("/categories/detail/" + row.id);
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `Bạn có chắc muốn xóa danh mục "${row.name}" không?`,
      "Xác nhận xóa",
      {
        confirmButtonText: "Xóa",
        cancelButtonText: "Hủy",
        type: "warning",
      }
    );

    // Nếu bấm "Xóa" → gọi API BE
    await axios.delete(`http://localhost:8080/api/categories/${row.id}`);
    ElMessage.success("Xóa danh mục thành công!");
    fetchCategories(); // load lại danh sách
  } catch (error) {
    if (error !== "cancel") {
      console.error("Lỗi khi xóa:", error);
      ElMessage.error("Xóa thất bại!");
    } else {
      ElMessage.info("Đã hủy xóa");
    }
  }
}

onMounted(() => {
  fetchCategories();
});
</script>

<style scoped>
.category-manager {
  margin-left: 220px;
  background-color: #f5f5f5;
  height: 100%;
  width: calc(100% - 220px);
  box-sizing: border-box;
}
.content-right {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-bottom: 10px;
  margin-top: 10px;
  margin-right: 13px;
}
.filter-container {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 15px;
  margin-bottom: 15px;
}

/* .filter-container .el-form-item {
  width: calc(50% - 10px);
} */
.filter-columns {
  display: flex;
  gap: 20px;
  width: 100%;
}

.left-column,
.right-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.filter-buttons {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 10px;
}

.add-button {
  position: fixed;
  bottom: 20px;
  right: 20px;
}
</style>
