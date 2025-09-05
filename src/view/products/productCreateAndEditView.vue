<template>
  <div class="p-4 my-form">
    <base-form
      ref="formRef"
      v-model="form"
      :fields="fields"
      :rules="rules"
      :file-lists="{ files: fileList }"
      :submit-loading="submitLoading"
      :submit-text="isEdit ? 'Cập nhật' : 'Thêm mới'"
      :can-submit="canSubmit"
      cancel-text="Hủy"
      @submit="handleSubmit"
      @cancel="handleCancel"
      @field-change="handleFieldChange"
      @field-blur="validateCategoryCode"
    />
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, computed, nextTick } from "vue";
import BaseForm from "@/components/BaseForm.vue";
import axios from "axios";
import { ElMessage } from "element-plus";
import router from "@/router";
import { useRoute } from "vue-router";

const route = useRoute();
const id = route.params.id; // lấy id từ /categories/edit/:id
const isEdit = !!id; // true nếu có id
const originalCode = ref(null);

const submitLoading = ref(false);
const errors = ref({});
const formRef = ref(null);
let debounceTimer = null; //giới hạn gọi API
const fileList = ref([]);
const form = ref({
  name: "",
  productCode: "",
  description: "",
  price: null,
  quantity: null,
  category_ids: [],
});

const fields = ref([
  {
    label: "Tên sản phẩm",
    prop: "name",
    type: "input",
    placeholder: "Nhập tên sản phẩm",
    required: true,
  },
  {
    label: "Mã",
    prop: "productCode",
    type: "input",
    placeholder: "Nhập mã sản phẩm",
    required: true,
  },
  {
    label: "Mô tả",
    prop: "description",
    type: "textarea",
    placeholder: "Nhập mô tả",
    required: true,
  },
  {
    label: "Giá bán",
    prop: "price",
    type: "number",
    placeholder: "Nhập giá bán",
    required: true,
  },
  {
    label: "Số lượng",
    prop: "quantity",
    type: "number",
    placeholder: "Nhập số lượng",
    required: true,
  },
  {
    label: "Danh mục",
    prop: "category_ids",
    type: "select",
    multiple: true,
    placeholder: "Chọn danh mục",
    options: [],
  },
  {
    label: "Hình ảnh",
    prop: "files",
    type: "upload",
    multiple: true,
    listType: "picture-card",
    accept: ".jpg,.png",
  },
]);
const codeValidation = reactive({
  checking: false,
  isValid: null,
  message: "",
});

onMounted(async () => {
  try {
    const res = await axios.get(
      "http://localhost:8080/api/categories/get-name"
    );
    // Giả sử API trả về [{id: 1, name: "Điện thoại"}, {id: 2, name: "Laptop"}]
    const categoryOptions = res.data.map((c) => ({
      label: c.name, // hiển thị tên
      value: c.id, // value là id
    }));
    console.log(categoryOptions);
    // gán lại cho field "Danh mục"
    const categoryField = fields.value.find((f) => f.prop === "category_ids");
    if (categoryField) {
      categoryField.options = categoryOptions;
    }
  } catch (e) {
    console.error("Lỗi load danh mục:", e);
  }
  if (!isEdit) return; // chỉ load khi edit

  try {
    const response = await axios.get(
      `http://localhost:8080/api/products/${encodeURIComponent(id)}`
    );

    // Cập nhật form data
    form.value = {
      name: response.data.name,
      productCode: response.data.productCode,
      description: response.data.description,
      price: response.data.price,
      quantity: response.data.quantity,
      // map categories thành mảng id
      category_ids: response.data.categories
        ? response.data.categories.map((c) => c.id)
        : [],
    };

    originalCode.value = response.data.productCode;

    // Map ảnh từ backend thành định dạng cho el-upload
    if (response.data.images && response.data.images.length > 0) {
      fileList.value = response.data.images.map((img, index) => ({
        id: img.idImage,
        uid: img.uuid || Date.now() + index, // uid bắt buộc cho el-upload
        name: img.filename || `image_${index}`,
        url: `data:image/jpeg;base64,${img.base64}`, // hiển thị từ base64
        status: "success",
        uuid: img.uuid,
        isExisting: true,
      }));
      console.log(fileList);
    }
  } catch (e) {
    console.error("Lỗi load sản phẩm:", e);
  }
});

const checkProductCodeExists = async (code) => {
  if (!code) return;

  if (code === originalCode.value) {
    codeValidation.isValid = true;
    codeValidation.message = "Mã sản phẩm giữ nguyên, hợp lệ";
    return;
  }
  try {
    codeValidation.checking = true;
    codeValidation.isValid = null;
    codeValidation.message = "Đang kiểm tra...";
    // Cập nhật UI ngay lập tức
    const productCodeField = fields.value.find((f) => f.prop === "productCode");
    if (productCodeField) {
      productCodeField.validation = { ...codeValidation };
    }
    const response = await axios.get(
      `http://localhost:8080/api/products/check-code/${encodeURIComponent(
        code
      )}`
    );
    if (response.data.exists === true) {
      codeValidation.isValid = false;
      codeValidation.message = response.data.message;
    } else {
      codeValidation.isValid = true;
      codeValidation.message = response.data.message;
    }
  } catch (error) {
    if (error.response && error.response.status === 404) {
      codeValidation.isValid = true;
      codeValidation.message = "Mã sản phẩm có thể sử dụng";
    } else {
      codeValidation.isValid = false;
      codeValidation.message = "Không thể kiểm tra mã sản phẩm";
    }
  } finally {
    codeValidation.checking = false;
    // Cập nhật UI sau khi hoàn thành
    const productCodeField = fields.value.find((f) => f.prop === "productCode");
    if (productCodeField) {
      productCodeField.validation = { ...codeValidation };
    }
    // Force validate để hiển thị lỗi trên form
    nextTick(() => {
      // formRef.value?.validate("productCode");
    });
  }
};

///
///
/// XEM LẠI ĐOẠN NÀY
const validateCodeRule = async (rule, value, callback) => {
  if (!value) {
    callback();
    return;
  }

  // Nếu đang check thì chờ
  if (codeValidation.checking) {
    callback();
    return;
  }

  // Nếu chưa check hoặc value thay đổi, thực hiện check
  if (
    codeValidation.isValid === null ||
    codeValidation.lastCheckedValue !== value
  ) {
    try {
      codeValidation.checking = true;
      codeValidation.lastCheckedValue = value;
      await checkProductCodeExists(value);
    } catch (error) {
      console.error("Check code error:", error);
    }
  }

  // Sau khi check xong, validate kết quả
  if (codeValidation.isValid === false) {
    callback(new Error(codeValidation.message));
  } else {
    callback();
  }
};

// ---- Gom rules một chỗ ----
const rules = {
  name: [
    { required: true, message: "Vui lòng nhập tên", trigger: "blur" },
    { max: 10, message: "Tên giới hạn 10 ký tự", trigger: ["blur", "change"] },
  ],
  productCode: [
    { required: true, message: "Vui lòng nhập mã sản phẩm", trigger: "blur" },
    { validator: validateCodeRule, trigger: ["blur", "change"] },
    { max: 10, message: "Mã giới hạn 10 ký tự", trigger: ["blur", "change"] },
    {
      validator: validateCodeRule,
      trigger: ["blur", "change"],
    },
  ],
  description: [
    { required: true, message: "Vui lòng nhập mô tả", trigger: "blur" },
    {
      max: 10,
      message: "Mô tả giới hạn 10 ký tự",
      trigger: ["blur", "change"],
    },
  ],
  price: [
    { required: true, message: "Vui lòng nhập giá bán", trigger: "blur" },
    {
      pattern: /^[0-9]+$/,
      message: "Giá bán chỉ được chứa số dương",
      trigger: ["blur", "change"],
    },
  ],
  quantity: [
    { required: true, message: "Vui lòng nhập số lượng", trigger: "blur" },
    {
      pattern: /^[0-9]+$/,
      message: "Số lượng chỉ được chứa số dương",
      trigger: ["blur", "change"],
    },
  ],
  category_ids: [
    { required: true, message: "Vui lòng chọn danh mục", trigger: "blur" },
  ],
};
// khi input thay đổi (@input)
const handleFieldChange = (prop, value) => {
  console.log("Field change: ", prop, value);
  if (prop === "productCode") {
    codeValidation.isValid = null;
    codeValidation.message = "";
    if (debounceTimer) clearTimeout(debounceTimer);

    const val = typeof value === "string" ? value.trim() : "";
    if (!val) return;

    debounceTimer = setTimeout(() => {
      checkProductCodeExists(val);
      // formRef.value.validate("productCode");
    }, 500);
  }
  if (prop === "files") {
    fileList.value = value;
  }
};
//validate front-end
const validateForm = async () => {
  try {
    await formRef.value.validate();
    return true;
  } catch (error) {
    console.log("Lỗi phía front-end: ", error);
    return false;
  }
};

const canSubmit = computed(() => {
  const isCodeValid =
    isEdit && form.value.productCode === originalCode.value
      ? true
      : codeValidation.isValid === true;

  return (
    form.value.name !== "" &&
    form.value.productCode !== "" &&
    form.value.description !== "" &&
    form.value.price !== null &&
    form.value.quantity !== null &&
    isCodeValid &&
    form.value.category_ids.length > 0
  );
});

async function submitForm() {
  try {
    submitLoading.value = true;
    errors.value = {};
    if (!(await validateForm())) return;
    if (codeValidation.isValid !== true) {
      ElMessage.error("Vui lòng kiểm tra lại mã sản phẩm");
      return;
    }
    console.log("Form: ", form);
    const formData = new FormData();
    formData.append("name", form.value.name);
    formData.append("productCode", form.value.productCode);
    formData.append("description", form.value.description);
    formData.append("price", form.value.price);
    formData.append("quantity", form.value.quantity);
    form.value.category_ids.forEach((id) => {
      formData.append("category_ids[]", id);
    });
    fileList.value.forEach((file, index) => {
      console.log(`File ${index}: `, file);
      if (file.raw) {
        formData.append("images", file.raw);
      } else if (file.isExisting) {
        // file cũ, vẫn giữ lại id
        formData.append("idImageKeeps", file.id);
      }
    });
    let response;
    if (isEdit) {
      // update
      response = await axios.put(
        `http://localhost:8080/api/products/${id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      ElMessage.success("Cập nhật sản phẩm thành công!");
    } else {
      // add
      response = await axios.post(
        "http://localhost:8080/api/products",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      ElMessage.success("Thêm sản phẩm thành công!");
    }

    console.log("Kết quả: ", response.data);
    router.push("/products");
  } catch (error) {
    console.error("Lỗi submit form: ", error);
    handleValidationErrors(error);
  } finally {
    submitLoading.value = false;
  }
}
const handleValidationErrors = (error) => {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;
    if (status === 400 && data.errors) {
      Object.keys(data.errors).forEach((field) => {
        errors.value[field] = data.errors[field];
      });
      ElMessage.error("Vui lòng kiểm tra lại thông tin");
    } else if (status === 400 && data.message) {
      ElMessage.error(data.message);
    } else if (status === 400 && Array.isArray(data)) {
      data.forEach((error) => {
        if (error.field && error.message) {
          errors.value[error.field] = error.message;
        }
      });
      ElMessage.error("Vui lòng kiểm tra lại thông tin!");
    } else {
      ElMessage.error(data.message || "Có lỗi xảy ra khi lưu sản phẩm!");
    }
  } else {
    ElMessage.error("Không thể kết nối đến server!");
  }
};
const handleSubmit = async () => {
  console.log("Form data before submit:", form);
  console.log("Files before submit:", fileList.value);
  await submitForm();
};
const handleCancel = async () => {
  router.push("/products");
};
</script>
