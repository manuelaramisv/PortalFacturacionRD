const WHATSAPP_NUMBER = "18495867076";
const MAIL_ENDPOINT = "https://formspree.io/f/mbgygwgw";
const COOKIE_CONSENT_KEY = "fiscalcore_cookie_consent_v1";

enforceHttps();

document.addEventListener("DOMContentLoaded", () => {
    initCardEntrance();
    initCardSpotlight();
    initNcfSelector();
    initItbisCalculator();
    initOrderModal();
    initLegalModal();
    initCookieBanner();
});

/* Redirección HTTPS en producción (ignora localhost / 127.0.0.1 / file:) */
function enforceHttps() {
    const isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.protocol === "file:";

    if (window.location.protocol === "http:" && !isLocalhost) {
        window.location.replace(`https://${window.location.host}${window.location.pathname}${window.location.search}${window.location.hash}`);
    }
}

/* 1. Entrada escalonada de precisión */
function initCardEntrance() {
    const cards = document.querySelectorAll(".bento-card");

    cards.forEach((card, index) => {
        card.style.opacity = "0";
        card.style.transform = "translateY(12px)";

        setTimeout(() => {
            card.style.opacity = "1";
            card.style.transform = "translateY(0)";
        }, index * 55);
    });
}

/* 2. Efecto Spotlight siguiendo el cursor */
function initCardSpotlight() {
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const cards = document.querySelectorAll(".bento-card");

    cards.forEach((card) => {
        card.addEventListener("mousemove", (event) => {
            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            card.style.setProperty("--mouse-x", `${x}px`);
            card.style.setProperty("--mouse-y", `${y}px`);
        });
    });
}

/* 3. Motor interactivo de comprobantes DGII + Vista XML / e-NCF */
function initNcfSelector() {
    const ncfData = {
        B01: {
            title: "B01 — Crédito Fiscal",
            badge: "ITBIS 18%",
            desc: "Validación automática de RNC activo en padrón DGII y desglose impositivo.",
            encf: "E310000000101",
            xml: "<Encabezado><TipoeCF>31</TipoeCF><eNCF>E310000000101</eNCF><ITBIS>18.00%</ITBIS></Encabezado>"
        },
        B02: {
            title: "B02 — Consumo",
            badge: "POS RÁPIDO",
            desc: "Emisión inmediata en mostrador para consumidor final sin requerir RNC.",
            encf: "E320000000205",
            xml: "<Encabezado><TipoeCF>32</TipoeCF><eNCF>E320000000205</eNCF><Modo>Consumo</Modo></Encabezado>"
        },
        B14: {
            title: "B14 — Regímenes Especiales",
            badge: "EXENTO ITBIS",
            desc: "Configuración tributaria especial para zonas francas y entidades acogidas.",
            encf: "E440000000018",
            xml: "<Encabezado><TipoeCF>44</TipoeCF><eNCF>E440000000018</eNCF><Regimen>Especial</Regimen></Encabezado>"
        },
        B15: {
            title: "B15 — Gubernamental",
            badge: "ESTADO RD",
            desc: "Formato estructurado para licitaciones, compras y contrataciones públicas.",
            encf: "E450000000009",
            xml: "<Encabezado><TipoeCF>45</TipoeCF><eNCF>E450000000009</eNCF><Sector>Gubernamental</Sector></Encabezado>"
        }
    };

    const tabs = document.querySelectorAll(".ncf-tab");
    const preview = document.getElementById("ncfPreview");
    const toggleBtn = document.getElementById("toggleNcfView");

    if (!preview || tabs.length === 0) return;

    let activeCode = "B01";
    let showXmlView = false;

    const renderPreview = () => {
        const info = ncfData[activeCode];
        if (!info) return;

        preview.style.opacity = "0";

        setTimeout(() => {
            if (showXmlView) {
                preview.innerHTML = `
          <div class="terminal-row">
            <span class="t-key">e-NCF:</span>
            <span class="t-val text-emerald">${info.encf}</span>
            <span class="t-badge">XML FIRMA X.509</span>
          </div>
          <div class="xml-snippet">${info.xml}</div>
        `;
            } else {
                preview.innerHTML = `
          <div class="terminal-row">
            <span class="t-key">TIPO:</span>
            <span class="t-val text-emerald">${info.title}</span>
            <span class="t-badge">${info.badge}</span>
          </div>
          <div class="terminal-row">
            <span class="t-key">PAYLOAD:</span>
            <span class="t-desc">${info.desc}</span>
          </div>
        `;
            }
            preview.style.opacity = "1";
        }, 120);
    };

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            activeCode = tab.dataset.ncf;
            renderPreview();
        });
    });

    if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
            showXmlView = !showXmlView;
            toggleBtn.textContent = showXmlView ? "Ver Resumen Fiscal" : "Ver XML / e-NCF";
            renderPreview();
        });
    }
}

/* 4. Calculadora Rápida de ITBIS (18%) */
function initItbisCalculator() {
    const input = document.getElementById("subtotalInput");
    const resSubtotal = document.getElementById("resSubtotal");
    const resItbis = document.getElementById("resItbis");
    const resTotal = document.getElementById("resTotal");

    if (!input || !resSubtotal || !resItbis || !resTotal) return;

    const formatRD = (amount) =>
        `RD$ ${amount.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    const updateCalculation = () => {
        const raw = parseFloat(input.value);
        const subtotal = Number.isFinite(raw) && raw > 0 ? raw : 0;
        const itbis = subtotal * 0.18;
        const total = subtotal + itbis;

        resSubtotal.textContent = formatRD(subtotal);
        resItbis.textContent = formatRD(itbis);
        resTotal.textContent = formatRD(total);
    };

    input.addEventListener("input", updateCalculation);
    updateCalculation();
}

/* 5. Control del Modal, Validación, Antispam, Correo y WhatsApp */
function initOrderModal() {
    const modal = document.getElementById("orderModal");
    const modalTitle = document.getElementById("modalTitle");
    const planInput = document.getElementById("selectedPlanInput");
    const btnDemo = document.getElementById("btnDemo");
    const closeModalBtn = document.getElementById("closeModal");
    const orderForm = document.getElementById("orderForm");
    const orderSummary = document.getElementById("orderSummary");
    const newOrderBtn = document.getElementById("newOrderBtn");
    const formError = document.getElementById("formError");
    const mailStatus = document.getElementById("mailStatus");
    const hpInput = document.getElementById("websiteHp");

    if (!modal) return;

    let modalOpenedAt = Date.now();

    const hideError = () => {
        if (formError) {
            formError.textContent = "";
            formError.hidden = true;
        }
    };

    const showError = (msg) => {
        if (formError) {
            formError.textContent = msg;
            formError.hidden = false;
        }
    };

    const resetModalView = () => {
        hideError();
        if (hpInput) hpInput.value = "";
        modalOpenedAt = Date.now();
        if (orderForm) orderForm.hidden = false;
        if (orderSummary) orderSummary.hidden = true;
    };

    const openModal = (title, planValue) => {
        modalTitle.textContent = title;
        planInput.value = planValue;
        resetModalView();
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        setTimeout(() => {
            const firstInput = document.getElementById("clientName");
            if (firstInput) firstInput.focus();
        }, 50);
    };

    const closeModal = () => {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    };

    document.querySelectorAll(".select-plan").forEach((btn) => {
        btn.addEventListener("click", () => {
            const plan = btn.dataset.plan || "Licencia";
            openModal(plan, plan);
        });
    });

    if (btnDemo) {
        btnDemo.addEventListener("click", () => {
            openModal("Solicitar Demostración Técnica", "Demo en Vivo");
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && modal.classList.contains("open")) {
            closeModal();
        }
    });

    if (newOrderBtn) {
        newOrderBtn.addEventListener("click", () => {
            resetModalView();
            const nameInput = document.getElementById("clientName");
            if (nameInput) nameInput.focus();
        });
    }

    if (orderForm) {
        orderForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            hideError();

            // Filtro antispam: honeypot lleno o envío demasiado rápido (< 1.5s)
            if ((hpInput && hpInput.value.trim() !== "") || (Date.now() - modalOpenedAt < 1500)) {
                showError("Solicitud bloqueada por filtro antispam. Intenta de nuevo con calma.");
                return;
            }

            const empresa = document.getElementById("clientName").value.trim();
            const rncRaw = document.getElementById("clientRnc").value.trim();
            const rncDigits = rncRaw.replace(/\D/g, "");
            const telefonoRaw = document.getElementById("clientPhone").value.trim();
            const telefonoDigits = telefonoRaw.replace(/\D/g, "");
            const plan = planInput.value;

            if (!empresa) {
                showError("Ingresa la razón social o nombre comercial.");
                return;
            }

            if (rncRaw && rncDigits.length !== 9 && rncDigits.length !== 11) {
                showError("El RNC debe tener 9 o 11 dígitos (o déjalo vacío).");
                return;
            }

            if (telefonoDigits.length < 10) {
                showError("Ingresa un número de teléfono o WhatsApp válido de al menos 10 dígitos.");
                return;
            }

            const rnc = rncRaw || "No especificado";
            const telefono = telefonoRaw;
            const submitBtn = orderForm.querySelector('button[type="submit"]');

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Enviando...";
            }

            let mailSentOk = false;

            if (MAIL_ENDPOINT) {
                try {
                    const payload = new FormData();
                    payload.append("plan", plan);
                    payload.append("empresa", empresa);
                    payload.append("rnc", rnc);
                    payload.append("telefono", telefono);
                    payload.append("origen", "FISCAL.CORE RD");
                    payload.append("_gotcha", hpInput ? hpInput.value : "");
                    payload.append("_subject", `Nueva solicitud FISCAL.CORE: ${empresa}`);

                    const response = await fetch(MAIL_ENDPOINT, {
                        method: "POST",
                        body: payload,
                        headers: {
                            "Accept": "application/json"
                        }
                    });

                    mailSentOk = response.ok;

                    if (!response.ok) {
                        const errorData = await response.json().catch(() => null);
                        console.warn("Respuesta de Formspree:", errorData);
                    }
                } catch (err) {
                    console.error("Error al enviar notificación por correo:", err);
                }
            }

            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = "Confirmar Solicitud";
            }

            if (mailStatus) {
                if (mailSentOk) {
                    mailStatus.textContent = "Aviso enviado al correo.";
                    mailStatus.classList.remove("warning");
                } else {
                    mailStatus.textContent = "No se confirmó el correo; envía directo por WhatsApp.";
                    mailStatus.classList.add("warning");
                }
            }

            document.getElementById("sumPlan").textContent = plan;
            document.getElementById("sumEmpresa").textContent = empresa;
            document.getElementById("sumRnc").textContent = rnc;
            document.getElementById("sumTelefono").textContent = telefono;

            const mensaje = [
                "Hola, quiero información sobre un sistema de facturación:",
                `• Opción: ${plan}`,
                `• Empresa: ${empresa}`,
                `• RNC: ${rnc}`,
                `• Teléfono: ${telefono}`
            ].join("\n");

            const waLink = document.getElementById("whatsappLink");
            if (waLink) {
                waLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
            }

            orderForm.hidden = true;
            if (orderSummary) orderSummary.hidden = false;
        });
    }
}

/* 6. Modal de Aviso Legal (RD), Privacidad y Cookies */
function initLegalModal() {
    const modal = document.getElementById("legalModal");
    const titleEl = document.getElementById("legalModalTitle");
    const bodyEl = document.getElementById("legalModalBody");
    const closeBtn = document.getElementById("closeLegalModal");

    if (!modal || !titleEl || !bodyEl) return;

    const docs = {
        aviso: {
            title: "Aviso Legal — República Dominicana",
            html: `
                <p><strong>FISCAL.CORE RD</strong> es una solución comercial privada de software y acompañamiento técnico para facturación y gestión en la República Dominicana. No constituye un portal oficial ni representa a la Dirección General de Impuestos Internos (DGII).</p>
                <p>Los precios de referencia (POS RD$ 14,500, ERP RD$ 28,000 y mantenimiento opcional RD$ 2,500/mes) y la condición de anticipo del 30% para iniciar el despliegue se rigen por acuerdos comerciales directos entre las partes y por las normas aplicables de protección al consumidor en República Dominicana.</p>
            `
        },
        privacidad: {
            title: "Política de Privacidad y Confidencialidad",
            html: `
                <p>Los datos enviados en el formulario (razón social o nombre comercial, RNC opcional y teléfono/WhatsApp) se utilizan únicamente para responder tu solicitud, preparar demostraciones o coordinar la instalación.</p>
                <p>El acceso no autorizado, alteración, divulgación o uso indebido de datos personales, registros electrónicos o comunicaciones privadas está sujeto a responsabilidad legal y a las disposiciones penales vigentes en la República Dominicana sobre delitos de alta tecnología, secretos y confidencialidad.</p>
                <p>Por seguridad, los datos bancarios privados no se publican en esta web y se comparten únicamente por canales directos validados.</p>
            `
        },
        cookies: {
            title: "Aviso de Cookies y Almacenamiento Local",
            html: `
                <p>Este sitio utiliza almacenamiento local del navegador para recordar tu preferencia sobre este aviso y puede cargar etiquetas de analítica web para medir visitas generales y rendimiento.</p>
                <p>Puedes borrar o bloquear las cookies y el almacenamiento local desde la configuración de tu navegador en cualquier momento.</p>
            `
        }
    };

    const openLegal = (key) => {
        const doc = docs[key] || docs.aviso;
        titleEl.textContent = doc.title;
        bodyEl.innerHTML = doc.html;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
    };

    const closeLegal = () => {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    };

    document.querySelectorAll("[data-legal]").forEach((btn) => {
        btn.addEventListener("click", () => openLegal(btn.dataset.legal));
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLegal);
    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeLegal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("open")) closeLegal();
    });
}

/* 7. Banner de Cookies */
function initCookieBanner() {
    const banner = document.getElementById("cookieBanner");
    const acceptBtn = document.getElementById("cookieAcceptBtn");
    const manageBtn = document.getElementById("cookieManageBtn");

    if (!banner) return;

    const saved = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!saved) {
        banner.hidden = false;
    }

    if (acceptBtn) {
        acceptBtn.addEventListener("click", () => {
            localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
            banner.hidden = true;
        });
    }

    if (manageBtn) {
        manageBtn.addEventListener("click", () => {
            const legalBtn = document.querySelector('[data-legal="cookies"]');
            if (legalBtn) legalBtn.click();
        });
    }
}
