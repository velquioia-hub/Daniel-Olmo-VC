/**
 * ==========================================================================
 * LÓGICA DE NEGOCIO - TARJETA DE VISITA DIGITAL VELQUIO
 * Funcionalidades: Descarga VCard, Copiar Enlace, Modal Código QR dinámico, Toasts
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // Datos del Profesional (Daniel Olmo - Velquio)
  const contactData = {
    firstName: 'Daniel',
    lastName: 'Olmo',
    phone: '+34667603127',
    email: 'velquioia@gmail.com',
    website: 'https://velquio.com',
    company: 'Velquio',
    jobTitle: 'Founder & IA Automation Specialist',
    note: 'Agencia de automatización de procesos utilizando n8n y WhatsApp. Especialistas en IA.'
  };

  // Referencias a elementos del DOM
  const btnSaveContact = document.getElementById('btn-save-contact');
  const btnShare = document.getElementById('btn-share');
  const btnQr = document.getElementById('btn-qr');
  const qrModal = document.getElementById('qr-modal');
  const btnModalClose = document.getElementById('btn-modal-close');
  const modalBackdropClose = document.getElementById('modal-backdrop-close');
  const qrCodePlaceholder = document.getElementById('qr-code-placeholder');
  const modalUrlText = document.getElementById('modal-url-text');
  const toastContainer = document.getElementById('toast-container');

  // Determinar la URL actual para compartir o generar el QR
  // Si se ejecuta localmente en archivo (file://), usaremos velquio.com de fallback
  const getCardUrl = () => {
    const currentUrl = window.location.href;
    if (currentUrl.startsWith('file:') || currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1')) {
      return 'https://velquio.com'; // URL de fallback en producción
    }
    return currentUrl;
  };

  /* ==========================================================================
     SISTEMA DE NOTIFICACIONES DE TOAST (Toasts)
     ========================================================================== */
  const showToast = (message, iconSvg = '') => {
    // Limitar toasts simultáneos a 2 para evitar saturar la pantalla
    if (toastContainer.children.length >= 2) {
      toastContainer.removeChild(toastContainer.firstChild);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    
    // Icono por defecto (check elegante en SVG) si no se especifica
    const defaultIcon = iconSvg || `
      <svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    `;

    toast.innerHTML = `
      ${defaultIcon}
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Eliminar el toast después de que termine la animación de desvanecimiento (3 segundos totales)
    setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3000);
  };

  /* ==========================================================================
     GENERADOR Y DESCARGADOR DE VCARD (.vcf)
     ========================================================================== */
  const downloadVCard = () => {
    try {
      // Ensamblado estructurado de la cadena VCF bajo estándar VCard 3.0
      const vcardLines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N;CHARSET=UTF-8:${contactData.lastName};${contactData.firstName};;;`,
        `FN;CHARSET=UTF-8:${contactData.firstName} ${contactData.lastName}`,
        `ORG;CHARSET=UTF-8:${contactData.company}`,
        `TITLE;CHARSET=UTF-8:${contactData.jobTitle}`,
        `TEL;TYPE=CELL,VOICE;VALUE=uri:tel:${contactData.phone}`,
        `EMAIL;TYPE=PREF,INTERNET:${contactData.email}`,
        `URL:${contactData.website}`,
        `NOTE;CHARSET=UTF-8:${contactData.note}`,
        'REV:' + new Date().toISOString(),
        'END:VCARD'
      ];
      
      const vcardContent = vcardLines.join('\r\n');
      
      // Creación del Blob para descarga binaria segura en móviles y ordenadores
      const blob = new Blob([vcardContent], { type: 'text/vcard;charset=utf-8;' });
      const filename = `${contactData.firstName}_${contactData.lastName}_${contactData.company}.vcf`;
      
      // Detección de navegadores antiguos de Microsoft / IE
      if (window.navigator && window.navigator.msSaveOrOpenBlob) {
        window.navigator.msSaveOrOpenBlob(blob, filename);
        showToast('Contacto guardado con éxito');
        return;
      }

      // Crear enlace de descarga virtual
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.href = url;
      link.setAttribute('download', filename);
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      
      // Limpieza de memoria
      document.body.removeChild(link);
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 100);

      // Feedback de éxito
      showToast('Contacto descargado. ¡Añádelo a tu agenda!');
      
    } catch (error) {
      console.error('Error al generar la VCard:', error);
      showToast('No se pudo descargar automáticamente. Inténtalo de nuevo.');
    }
  };

  if (btnSaveContact) {
    btnSaveContact.addEventListener('click', downloadVCard);
  }

  /* ==========================================================================
     COPIAR ENLACE AL PORTAPAPELES (Compartir)
     ========================================================================== */
  const shareCard = async () => {
    const cardUrl = getCardUrl();
    
    // Icono específico de "compartido"
    const shareIcon = `
      <svg class="toast-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
        <polyline points="16 6 12 2 8 6" />
        <line x1="12" y1="2" x2="12" y2="15" />
      </svg>
    `;

    // Intentar usar el menú de compartir nativo del móvil (Web Share API)
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Contacto: ${contactData.firstName} ${contactData.lastName}`,
          text: `Tarjeta de presentación digital de ${contactData.firstName} ${contactData.lastName} - ${contactData.company}`,
          url: cardUrl
        });
        showToast('¡Tarjeta compartida!', shareIcon);
        return;
      } catch (error) {
        // Si el usuario cancela la acción, no hacemos nada.
        // Si hay otro error, pasamos al fallback de copiar al portapapeles.
        if (error.name !== 'AbortError') {
          console.warn('Fallo al usar Web Share API, recurriendo a copiado clásico:', error);
        } else {
          return; // El usuario canceló la acción nativa de compartir
        }
      }
    }

    // Fallback: Copiar enlace al portapapeles
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(cardUrl);
        showToast('¡Enlace copiado al portapapeles!', shareIcon);
      } else {
        // Fallback para navegadores antiguos sin Clipboard API
        const textArea = document.createElement('textarea');
        textArea.value = cardUrl;
        textArea.style.position = 'fixed'; // Evitar scroll lateral
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        
        if (successful) {
          showToast('¡Enlace copiado al portapapeles!', shareIcon);
        } else {
          throw new Error('Copiado no soportado');
        }
      }
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err);
      showToast('Error al copiar enlace. Copia la URL de la barra de direcciones.');
    }
  };

  if (btnShare) {
    btnShare.addEventListener('click', shareCard);
  }

  /* ==========================================================================
     MODAL DE CÓDIGO QR INTERACTIVO
     ========================================================================== */
  const openQrModal = () => {
    const cardUrl = getCardUrl();
    
    // Limpiar el contenedor QR primero
    qrCodePlaceholder.innerHTML = '';
    
    // Generar la URL de la API de Códigos QR rápida y segura (goqr.me)
    // Usamos el formato codificado para que no haya problemas de parseo de caracteres especiales
    const encodedUrl = encodeURIComponent(cardUrl);
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodedUrl}&color=130B24&bgcolor=FFFFFF&qzone=1`;
    
    // Crear el elemento de imagen para el QR
    const qrImg = document.createElement('img');
    qrImg.src = qrApiUrl;
    qrImg.alt = `Código QR para escanear contacto de Daniel Olmo`;
    qrImg.onload = () => {
      // Una vez cargada la imagen, quitamos posibles animaciones de cargando y la mostramos nítida
      qrImg.style.opacity = '1';
    };
    qrImg.style.opacity = '0';
    qrImg.style.transition = 'opacity 0.3s ease';
    
    // Mostrar la URL formateada debajo para que el usuario la lea
    // Quitamos los prefijos https:// y www. para que se vea más limpio
    const cleanDisplayUrl = cardUrl
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '');
      
    modalUrlText.textContent = cleanDisplayUrl;
    
    // Insertar la imagen en el contenedor
    qrCodePlaceholder.appendChild(qrImg);
    
    // Mostrar el modal activando la clase CSS
    qrModal.classList.add('active');
    qrModal.setAttribute('aria-hidden', 'false');
    
    // Bloquear el scroll del fondo en móviles
    document.body.style.overflow = 'hidden';
  };

  const closeQrModal = () => {
    qrModal.classList.remove('active');
    qrModal.setAttribute('aria-hidden', 'true');
    
    // Devolver el scroll normal
    document.body.style.overflow = '';
  };

  if (btnQr) {
    btnQr.addEventListener('click', openQrModal);
  }

  if (btnModalClose) {
    btnModalClose.addEventListener('click', closeQrModal);
  }

  if (modalBackdropClose) {
    modalBackdropClose.addEventListener('click', closeQrModal);
  }

  // Cerrar modal al presionar la tecla Esc
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && qrModal.classList.contains('active')) {
      closeQrModal();
    }
  });
});
