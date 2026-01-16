const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const BASE_URL = 'http://47.83.9.28:8013/api/v1';

async function testDelete() {
  try {
    // 1. Login
    console.log('Logging in...');
    const loginParams = new URLSearchParams();
    loginParams.append('username', 'admin');
    loginParams.append('password', 'admin123');
    
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, loginParams, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    const token = loginRes.data.access_token;
    console.log('Login success, token:', token.substring(0, 10) + '...');

    // 2. Upload a file (to have something to delete)
    console.log('Uploading dummy file...');
    const formData = new FormData();
    // Create a dummy buffer
    const buffer = Buffer.from('test content');
    formData.append('file', buffer, 'test_delete_check.txt');
    formData.append('kb_type', 'safety');
    formData.append('tags', JSON.stringify(['shared']));

    const uploadRes = await axios.post(`${BASE_URL}/knowledge/upload`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    });
    const fileId = uploadRes.data.id;
    console.log('Upload success, file ID:', fileId);

    // 3. Delete the file
    console.log(`Deleting file ID: ${fileId}...`);
    try {
        const deleteRes = await axios.delete(`${BASE_URL}/knowledge/files/${fileId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log('Delete response status:', deleteRes.status);
        console.log('Delete response data:', deleteRes.data);
    } catch (delErr) {
        console.error('Delete failed!');
        if (delErr.response) {
            console.error('Status:', delErr.response.status);
            console.error('Data:', delErr.response.data);
        } else {
            console.error(delErr.message);
        }
    }

  } catch (error) {
    console.error('Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testDelete();

