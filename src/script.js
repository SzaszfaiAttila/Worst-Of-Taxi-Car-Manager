// ==================== CONFIG ====================
const NEPTUN = 'SNEK28';
const API_BASE = 'https://iit-playground.arondev.hu/api/';

// Allowrd Brands based on the API
const ALLOWED_BRANDS = [
    'Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW',
    'Mercedes-Benz', 'Volkswagen', 'Audi', 'Hyundai', 'Kia',
    'Subaru', 'Lexus', 'Mazda', 'Tesla', 'Jeep', 'Porsche',
    'Volvo', 'Jaguar', 'Land Rover', 'Mitsubishi', 'Ferrari', 'Lamborghini'
];

// ==================== HELPERS ====================

/* API call management */
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${NEPTUN}/${endpoint}`;

    const defaultHeaders = {
        'Content-Type': 'application/json',
    };

    const config = {
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
        ...options,
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
        const errorMessage = data.message || `Error (${response.status})`;
        throw new Error(errorMessage);
    }

    return data;
}

/* Logic Validation */
function validateCarData(carData) {
    const errors = [];

    if (!ALLOWED_BRANDS.includes(carData.brand)) {
        errors.push('Invalid Brand. Pick from the list.');
    }

    if (!carData.model || carData.model.trim().length === 0) {
        errors.push('You must specify a model.');
    }

    if (carData.electric) {
        if (carData.fuelUse !== 0) {
            errors.push('In case of an electric car, fuel consumption has to be 0!');
        }
    } else {
        if (carData.fuelUse <= 0) {
            errors.push('In case of a non-electric car, fuel consumption has to be above 0!');
        }
    }

    if (!carData.owner || !/.* .+/.test(carData.owner)) {
        errors.push('Owner field must contain a space character (FULL NAME)!');
    }

    if (!carData.dayOfCommission) {
        errors.push('You must specify the day of commission!');
    } else {
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(carData.dayOfCommission)) {
            errors.push('Not a valid date format (YYYY-MM-DD)!');
        }
    }

    return errors;
}

/* Display Error Message */
function showError(elementId, message) {
    const errorDiv = document.getElementById(elementId);
    errorDiv.textContent = 'Error: ' + message;
    errorDiv.style.display = 'block';
    setTimeout(() => {
        errorDiv.style.display = 'none';
    }, 5000);
}

function showLoading(show) {
    const tbody = document.getElementById('carTableBody');
    if (show) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading">Loading...</td></tr>';
    }
}

// ==================== VIEW HANDLING ====================

function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

function navigateToView(view, params = {}) {
    const url = new URL(window.location);
    if (view === 'detail') {
        url.searchParams.set('id', params.id);
    } else {
        url.searchParams.delete('id');
    }
    window.history.pushState({}, '', url);
    handleRouting();
}

async function handleRouting() {
    const carId = getQueryParam('id');

    if (carId) {
        document.getElementById('carListView').style.display = 'none';
        document.getElementById('carDetailView').style.display = 'block';
        await loadCarDetail(parseInt(carId));
    } else {
        document.getElementById('carListView').style.display = 'block';
        document.getElementById('carDetailView').style.display = 'none';
        await loadCarList();
    }
}

// ==================== API OPERATIONS ====================

async function loadCarList() {
    showLoading(true);
    try {
        const cars = await apiRequest('car');
        displayCarList(cars);
        document.getElementById('carListMessage').style.display = 'none';
    } catch (error) {
        showError('carListMessage', `Error when loading the list: ${error.message}`);
        document.getElementById('carTableBody').innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    Couldn't load the car list. Try again later.
                </td>
            </tr>
        `;
    }
}

function displayCarList(cars) {
    const tbody = document.getElementById('carTableBody');

    if (!cars || cars.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    Nothing to show. Click on "Add New Car"!
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = cars.map(car => `
        <tr onclick="navigateToView('detail', { id: ${car.id} })" style="cursor: pointer;">
            <td>#${car.id} ${car.electric ? '<span class="electric-badge">Electric</span>' : ''}</td>
            <td>${escapeHtml(car.brand)}</td>
            <td>${escapeHtml(car.model)}</td>
            <td>${escapeHtml(car.owner)}</td>
            <td>
                <div class="car-actions" onclick="event.stopPropagation()">
                    <button class="btn btn-primary" onclick="navigateToView('detail', { id: ${car.id} })" style="padding: 0.3rem 0.8rem; font-size: 0.8rem;">
                    Details
                    </button>
                    <button class="btn btn-danger" onclick="deleteCar(${car.id})" style="padding: 0.3rem 0.8rem; font-size: 0.8rem;">
                    Delete
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function loadCarDetail(id) {
    const detailDiv = document.getElementById('carDetailContent');
    detailDiv.innerHTML = '<div class="loading">Loading Data...</div>';

    try {
        const car = await apiRequest(`car/${id}`);
        displayCarDetail(car);
    } catch (error) {
        detailDiv.innerHTML = `
            <div class="error-message" style="display: block;">
                Error when loading the car: ${error.message}
            </div>
        `;
    }
}

function displayCarDetail(car) {
    const detailDiv = document.getElementById('carDetailContent');

    detailDiv.innerHTML = `
        <div class="car-detail-grid">
            <div class="detail-label">ID:</div>
            <div class="detail-value">#${car.id}</div>

            <div class="detail-label">Brand:</div>
            <div class="detail-value">${escapeHtml(car.brand)}</div>

            <div class="detail-label">Model:</div>
            <div class="detail-value">${escapeHtml(car.model)}</div>

            <div class="detail-label">Fuel Consumption:</div>
            <div class="detail-value">${car.fuelUse} L/100km</div>

            <div class="detail-label">Electric:</div>
            <div class="detail-value">${car.electric ? 'Yes (Gay)' : 'Hell No'}</div>

            <div class="detail-label">Owner:</div>
            <div class="detail-value">${escapeHtml(car.owner)}</div>

            <div class="detail-label">Date of Commission:</div>
            <div class="detail-value">${car.dayOfCommission}</div>
        </div>
    `;

    window.currentCar = car;
}

async function createCar(carData) {
    try {
        const newCar = await apiRequest('car', {
            method: 'POST',
            body: carData
        });

        closeModal();
        await loadCarList();
        alert('Car created successfully!');
        return newCar;
    } catch (error) {
        if (error.message.includes('maximum of 10 cars')) {
            throw new Error('You reached the maximum car limit of 10!');
        }
        throw error;
    }
}

async function updateCar(carData) {
    try {
        const updatedCar = await apiRequest('car', {
            method: 'PUT',
            body: carData
        });

        closeModal();
        await navigateToView('detail', { id: updatedCar.id });
        alert('Car modified successfully!');
        return updatedCar;
    } catch (error) {
        throw error;
    }
}

async function deleteCar(id) {
    if (!confirm('Are you sure you want to delete this car?')) {
        return;
    }

    try {
        await apiRequest(`car/${id}`, {
            method: 'DELETE'
        });

        await navigateToView('list');
        alert('Car deleted successfully!');
    } catch (error) {
        alert(`Error when deleting: ${error.message}`);
    }
}

// ==================== MODAL HANDLING ====================

function openModal(mode, carData = null) {
    const modal = document.getElementById('carModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('carForm');
    const formError = document.getElementById('formError');

    form.reset();
    formError.style.display = 'none';

    populateBrandSelect();

    if (mode === 'edit' && carData) {
        title.textContent = 'Editing the car';
        document.getElementById('carId').value = carData.id;
        document.getElementById('brand').value = carData.brand;
        document.getElementById('model').value = carData.model;
        document.getElementById('fuelUse').value = carData.fuelUse;
        document.getElementById('electric').checked = carData.electric;
        document.getElementById('owner').value = carData.owner;
        document.getElementById('dayOfCommission').value = carData.dayOfCommission;
    } else {
        title.textContent = 'Adding a new car';
        document.getElementById('carId').value = '';
    }

    modal.style.display = 'block';
}

function closeModal() {
    document.getElementById('carModal').style.display = 'none';
}

function populateBrandSelect() {
    const select = document.getElementById('brand');
    if (select.options.length > 1) return;

    select.innerHTML = '<option value="">Pick a Brand</option>' +
        ALLOWED_BRANDS.map(brand => `<option value="${brand}">${brand}</option>`).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== EVENT HANDLING ====================

document.addEventListener('DOMContentLoaded', () => {
    handleRouting();

    window.addEventListener('popstate', handleRouting);

    document.getElementById('addCarBtn').addEventListener('click', () => {
        openModal('create');
    });

    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    window.addEventListener('click', (event) => {
        if (event.target === document.getElementById('carModal')) {
            closeModal();
        }
    });

    document.getElementById('carForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const formError = document.getElementById('formError');
        formError.style.display = 'none';

        const carData = {
            brand: document.getElementById('brand').value,
            model: document.getElementById('model').value.trim(),
            fuelUse: parseFloat(document.getElementById('fuelUse').value) || 0,
            electric: document.getElementById('electric').checked,
            owner: document.getElementById('owner').value.trim(),
            dayOfCommission: document.getElementById('dayOfCommission').value
        };

        const validationErrors = validateCarData(carData);
        if (validationErrors.length > 0) {
            formError.innerHTML = validationErrors.join('<br>');
            formError.style.display = 'block';
            return;
        }

        const carId = document.getElementById('carId').value;
        try {
            if (carId) {
                carData.id = parseInt(carId);
                await updateCar(carData);
            } else {
                await createCar(carData);
            }
        } catch (error) {
            formError.textContent = 'Error: ' + error.message;
            formError.style.display = 'block';
        }
    });

    document.getElementById('backBtn').addEventListener('click', () => {
        navigateToView('list');
    });

    document.getElementById('editCarBtn').addEventListener('click', () => {
        if (window.currentCar) {
            openModal('edit', window.currentCar);
        }
    });

    document.getElementById('deleteCarBtn').addEventListener('click', () => {
        if (window.currentCar) {
            deleteCar(window.currentCar.id);
        }
    });
});

window.navigateToView = navigateToView;
window.deleteCar = deleteCar;
