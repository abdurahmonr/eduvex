/**
 * Chek rasmini siqib base64 JPEG data URL qaytaradi.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function compressReceiptImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Fayl tanlanmadi'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('Faqat rasm fayllari (JPG, PNG, WebP) yuklanishi mumkin!'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 1200;
        let { width, height } = img;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Rasmni qayta ishlashda xatolik yuz berdi'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error("Faylni o'qishda xatolik"));
    reader.readAsDataURL(file);
  });
}
