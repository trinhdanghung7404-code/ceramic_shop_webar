document.addEventListener('DOMContentLoaded', () => {
  const viewer = document.getElementById('main-viewer');
  const viewerPosterText = document.getElementById('viewer-poster-text');

  // Product API info card
  const productApiName = document.getElementById('product-api-name');
  const productApiDims = document.getElementById('product-api-dims');
  const productApiStatus = document.getElementById('product-api-status');
  const badgeDimsDisplay = document.getElementById('badge-dims-display');

  // Quick view, theme & QR
  const quickViewBtns = document.querySelectorAll('.quick-views button');
  const qrcodeBox = document.getElementById('qrcode-box');
  const qrPanelCard = document.getElementById('qr-panel-card');
  const lanUrlText = document.getElementById('lan-url-text');
  const copyUrlBtn = document.getElementById('copy-url-btn');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');

  // Đồng bộ nút chuyển giao diện Sáng / Tối
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem('ceramic_theme_mode', 'manual');
        localStorage.setItem('ceramic_theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    });
  }

  // Ẩn khung QR trên điện thoại vì đang ở trên di động rồi
  const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (isMobileDevice && qrPanelCard) {
    qrPanelCard.style.display = 'none';
  }

  let pendingTargetDimensions = null; // { width, height, depth } in cm

  function showProductStatus(msg, isError = false) {
    if (!productApiStatus) return;
    if (!msg) {
      productApiStatus.style.display = 'none';
      productApiStatus.textContent = '';
      return;
    }
    productApiStatus.style.display = 'block';
    productApiStatus.style.color = isError ? '#fca5a5' : '#fde68a';
    productApiStatus.textContent = msg;
  }

  function applyRealWorldScaleFromDimensions() {
    if (!pendingTargetDimensions || typeof viewer.getDimensions !== 'function') return;
    const { width, height, depth } = pendingTargetDimensions;
    if (!height || height <= 0) return;

    viewer.scale = '1 1 1';
    const current = viewer.getDimensions();
    if (!current || current.y <= 0) return;

    const targetHeightM = height / 100.0;
    const uniformScale = targetHeightM / current.y;
    viewer.scale = `${uniformScale.toFixed(4)} ${uniformScale.toFixed(4)} ${uniformScale.toFixed(4)}`;
    viewer.setAttribute('ar-scale', 'fixed');

    if (badgeDimsDisplay) {
      const wM = ((width || current.x * uniformScale * 100) / 100).toFixed(2);
      const hM = targetHeightM.toFixed(2);
      const dM = ((depth || current.z * uniformScale * 100) / 100).toFixed(2);
      badgeDimsDisplay.textContent = `${wM}m × ${hM}m × ${dM}m`;
    }
  }

  viewer.addEventListener('load', () => {
    applyRealWorldScaleFromDimensions();
  });

  function loadModelIntoViewer({ name, glbUrl, placement = 'floor', dimensions = null }) {
    pendingTargetDimensions = dimensions;

    viewer.scale = '1 1 1';
    viewer.setAttribute('ar-placement', placement === 'wall' ? 'wall' : 'floor');
    viewer.setAttribute('ar-scale', 'fixed');
    viewer.removeAttribute('ios-src');

    if (glbUrl) {
      viewer.src = glbUrl;
      if (/\.glb(\?.*)?$/i.test(glbUrl)) {
        const usdzUrl = glbUrl.replace(/\.glb(\?.*)?$/i, '.usdz$1');
        fetch(usdzUrl, { method: 'HEAD' })
          .then((res) => {
            if (res.ok && viewer.src === glbUrl) {
              viewer.setAttribute('ios-src', usdzUrl);
            }
          })
          .catch(() => {});
      }
    }

    if (name) {
      viewer.setAttribute('alt', name);
    }
  }

  async function initFromUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('productId') || params.get('id');
    const directModel = params.get('model');
    const apiBase = params.get('apiBase') || '';

    if (productId) {
      productApiName.textContent = 'Đang tải...';
      productApiDims.textContent = '--';
      showProductStatus('Đang lấy thông tin sản phẩm từ hệ thống...', false);

      try {
        const res = await fetch(`${apiBase}/api/v1/products/${encodeURIComponent(productId)}`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = await res.json();
        const product = json?.data;

        if (!product) {
          throw new Error('Không tìm thấy dữ liệu sản phẩm');
        }

        const dims = product.dimensions;
        const placement = product.arPlacement || 'floor';

        productApiName.textContent = product.name || 'Tác phẩm gốm';
        productApiDims.textContent = dims
          ? `Cao ${dims.height}cm × Rộng ${dims.width}cm`
          : 'Chưa khai báo';

        if (product.glbUrl) {
          showProductStatus('');
          loadModelIntoViewer({
            name: product.name,
            glbUrl: product.glbUrl,
            placement,
            dimensions: dims
          });
        } else {
          if (viewerPosterText) {
            viewerPosterText.textContent = 'Sản phẩm này chưa có mô hình 3D (.glb)';
          }
          showProductStatus('Sản phẩm này chưa được nạp file 3D (.glb) trên Backend.', true);
        }
      } catch (err) {
        productApiName.textContent = 'Lỗi tải sản phẩm';
        if (viewerPosterText) {
          viewerPosterText.textContent = 'Không thể tải thông tin sản phẩm';
        }
        showProductStatus(`Không lấy được thông tin sản phẩm (${err.message}).`, true);
      }
      return;
    }

    if (directModel) {
      const title = params.get('title') || 'Mô hình 3D sản phẩm';
      const placement = params.get('placement') || 'floor';
      const w = parseFloat(params.get('w'));
      const h = parseFloat(params.get('h'));
      const d = parseFloat(params.get('d'));
      const dims = (!isNaN(w) && !isNaN(h)) ? { width: w, height: h, depth: !isNaN(d) ? d : w } : null;

      productApiName.textContent = title;
      productApiDims.textContent = dims ? `Cao ${dims.height}cm × Rộng ${dims.width}cm` : 'Mặc định 1:1';
      showProductStatus('');

      loadModelIntoViewer({
        name: title,
        glbUrl: directModel,
        placement,
        dimensions: dims
      });
      return;
    }

    if (viewerPosterText) {
      viewerPosterText.textContent = 'Chưa có sản phẩm nào được chọn.';
    }
    showProductStatus('Vui lòng mở từ trang sản phẩm để xem 3D & AR.', false);
  }

  // Preset các góc nhìn Camera
  quickViewBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const orbit = btn.getAttribute('data-orbit');
      viewer.cameraOrbit = orbit;
    });
  });

  // Tạo QR Code theo URL hiện tại
  const currentUrl = window.location.href;
  lanUrlText.textContent = currentUrl;

  if (typeof QRCode !== 'undefined') {
    new QRCode(qrcodeBox, {
      text: currentUrl,
      width: 130,
      height: 130,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  // Nút sao chép URL
  copyUrlBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(currentUrl).then(() => {
      copyUrlBtn.textContent = 'Đã chép!';
      setTimeout(() => (copyUrlBtn.textContent = 'Copy'), 2000);
    });
  });

  initFromUrlParams();
});
