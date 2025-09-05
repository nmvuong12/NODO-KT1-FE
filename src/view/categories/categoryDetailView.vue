<template>
  <div class="p-4 my-form">
    <BaseForm
      ref="formRef"
      v-model="form"
      :fields="computedFields"
      :rules="rules"
      :file-lists="{ files: fileList }"
      can-submit="true"
      submit-text="Sửa"
      cancel-text="Quay lại"
      @submit="handleEdit(id)"
      @cancel="handleCancel"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import BaseForm from "@/components/BaseForm.vue";
import axios from "axios";
import router from "@/router";
import { useRoute } from "vue-router";

const route = useRoute();
const id = route.params.id; // lấy id từ /categories/edit/:id
const isEdit = !!id; // true nếu có id
const isView = route.path.includes("detail"); // ví dụ /categories/detail/:id

const fileList = ref([]);

// State
const form = ref({
  name: "",
  categoryCode: "",
  description: "",
  status: "",
  createdDate: "",
  modifiedDate: "",
  createdBy: "",
  modifiedBy: "",
  // files: [],
});

// Cấu hình các field
const fields = [
  {
    label: "Tên danh mục",
    prop: "name",
    type: "input",
    required: true,
  },
  {
    label: "Mã danh mục",
    prop: "categoryCode",
    type: "input",
    required: true,
  },
  {
    label: "Mô tả",
    prop: "description",
    type: "textarea",
    rows: 4,
  },
  {
    label: "Trạng thái",
    prop: "status",
    type: "input",
    required: true,
  },
  {
    label: "Ngày tạo",
    prop: "createdDate",
    type: "input",
    required: true,
  },
  {
    label: "Người tạo",
    prop: "createdBy",
    type: "input",
    required: true,
  },
  {
    label: "Ngày sửa",
    prop: "modifiedDate",
    type: "input",
    required: true,
  },
  {
    label: "Người sửa",
    prop: "modifiedBy",
    type: "input",
    required: true,
  },
  {
    label: "Hình ảnh",
    prop: "files",
    type: "upload",
    multiple: true,
    listType: "picture-card",
    accept: ".jpg,.png",
  },
];

const computedFields = computed(() =>
  fields.map((f) => ({
    ...f,
    readonly: isView || f.readonly,
    disabled: isView || f.disabled,
  }))
);
onMounted(async () => {
  if (!isEdit) return; // chỉ load khi edit

  try {
    const response = await axios.get(
      `http://localhost:8080/api/categories/detail/${encodeURIComponent(id)}`
    );

    // Cập nhật form data
    form.value = {
      name: response.data.name,
      categoryCode: response.data.categoryCode,
      description: response.data.description,
      status: response.data.status === "1" ? "Còn bán" : "Ngừng bán",
      createdDate: response.data.createdDate,
      modifiedDate: response.data.modifiedDate,
      createdBy: response.data.createdBy,
      modifiedBy: response.data.modifiedBy,
    };

    // Map ảnh từ backend thành định dạng cho el-upload
    if (response.data.images && response.data.images.length > 0) {
      fileList.value = response.data.images.map((img, index) => ({
        id: img.idImage,
        uid: img.uuid || Date.now() + index, // uid bắt buộc cho el-upload
        name: img.filename || `image_${index}`,
        url: `data:image/jpeg;base64,${img.base64}`, // ⚡ hiển thị từ base64
        status: "success",
        uuid: img.uuid,
        isExisting: true,
      }));
      console.log(fileList);
    }
  } catch (e) {
    console.error("Lỗi load danh mục:", e);
  }
});
const handleEdit = (id) => {
  router.push("/categories/edit/" + id);
};

const handleCancel = () => {
  console.log("Đã hủy");
  router.push("/categories");
};
</script>
<style></style>
