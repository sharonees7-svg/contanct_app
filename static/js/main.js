let allContacts = [];

// Fetch and display contacts
async function fetchContacts() {
    try {
        const response = await fetch('/api/contacts');
        allContacts = await response.json();
        renderContacts(allContacts);
    } catch (error) {
        console.error('Error fetching contacts:', error);
    }
}

function renderContacts(contacts) {
    const grid = document.getElementById('contactsGrid');
    grid.innerHTML = '';

    if (contacts.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem; opacity: 0.5;">
                <i class="ph ph-address-book" style="font-size: 4rem; display: block; margin-bottom: 1rem;"></i>
                <p>No contacts found. Add your first one!</p>
            </div>
        `;
        return;
    }

    contacts.forEach(contact => {
        const card = document.createElement('div');
        card.className = 'contact-card';
        card.innerHTML = `
            <div class="contact-avatar" style="${contact.image_url ? `background: url(${contact.image_url}) center/cover;` : ''}">
                ${contact.image_url ? '' : contact.name.charAt(0).toUpperCase()}
            </div>
            <div class="contact-info">
                <h3>${contact.name}</h3>
                <p><i class="ph ph-phone"></i> ${contact.phone}</p>
                ${contact.email ? `<p><i class="ph ph-envelope"></i> ${contact.email}</p>` : ''}
                ${contact.notes ? `<p><i class="ph ph-note"></i> ${contact.notes}</p>` : ''}
            </div>
            <div class="contact-actions">
                <button class="action-btn" onclick="editContact(${contact.id})">
                    <i class="ph ph-pencil"></i>
                </button>
                <button class="action-btn delete" onclick="deleteContact(${contact.id})">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Image Preview
document.getElementById('imageInput').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            document.getElementById('imagePreview').innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
        }
        reader.readAsDataURL(file);
    }
});

// Search functionality
document.getElementById('searchInput').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allContacts.filter(c =>
        c.name.toLowerCase().includes(term) ||
        c.phone.includes(term) ||
        (c.email && c.email.toLowerCase().includes(term))
    );
    renderContacts(filtered);
});

// Modal controls
function openModal(contact = null) {
    const modal = document.getElementById('contactModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('contactForm');
    const preview = document.getElementById('imagePreview');

    preview.innerHTML = '<i class="ph ph-user" style="font-size: 2rem; color: var(--text-dim);"></i>';

    if (contact) {
        title.innerText = 'Edit Contact';
        document.getElementById('contactId').value = contact.id;
        document.getElementById('name').value = contact.name;
        document.getElementById('phone').value = contact.phone;
        document.getElementById('email').value = contact.email || '';
        document.getElementById('notes').value = contact.notes || '';
        if (contact.image_url) {
            preview.innerHTML = `<img src="${contact.image_url}" style="width: 100%; height: 100%; object-fit: cover;">`;
        }
    } else {
        title.innerText = 'New Contact';
        form.reset();
        document.getElementById('contactId').value = '';
    }

    modal.classList.add('active');
}

function closeModal() {
    document.getElementById('contactModal').classList.remove('active');
}

// Form submission
document.getElementById('contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('contactId').value;
    const formData = new FormData();
    formData.append('name', document.getElementById('name').value);
    formData.append('phone', document.getElementById('phone').value);
    formData.append('email', document.getElementById('email').value);
    formData.append('notes', document.getElementById('notes').value);

    const imageInput = document.getElementById('imageInput');
    if (imageInput.files[0]) {
        formData.append('image', imageInput.files[0]);
    }

    const url = id ? `/api/contacts/${id}` : '/api/contacts';

    try {
        const response = await fetch(url, {
            method: 'POST', // Both add and update now use POST for FormData handling
            body: formData
        });

        if (response.ok) {
            closeModal();
            fetchContacts();
        }
    } catch (error) {
        console.error('Error saving contact:', error);
    }
});

async function editContact(id) {
    const contact = allContacts.find(c => c.id === id);
    if (contact) openModal(contact);
}

async function deleteContact(id) {
    if (confirm('Are you sure you want to delete this contact?')) {
        try {
            const response = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
            if (response.ok) fetchContacts();
        } catch (error) {
            console.error('Error deleting contact:', error);
        }
    }
}

// Initial load
fetchContacts(); 
