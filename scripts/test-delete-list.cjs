const axios = require('axios');

const BASE_URL = 'http://47.83.9.28:8013/api/v1';

async function testListAndDelete() {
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
    console.log('Login success');

    // 2. List Files
    console.log('Listing files...');
    const listRes = await axios.get(`${BASE_URL}/knowledge/files`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    // Handle { total, files } or array
    let files = [];
    if (Array.isArray(listRes.data)) {
        files = listRes.data;
    } else if (listRes.data && listRes.data.files) {
        files = listRes.data.files;
    }
    
    console.log(`Found ${files.length} files.`);

    if (files.length === 0) {
        console.log('No files to delete. Cannot test delete.');
        return;
    }

    const fileToDelete = files[0];
    console.log(`Attempting to delete file ID: ${fileToDelete.id} (${fileToDelete.filename})...`);

    // 3. Delete
    try {
        const deleteRes = await axios.delete(`${BASE_URL}/knowledge/files/${fileToDelete.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log('Delete response status:', deleteRes.status);
        console.log('Delete response data:', deleteRes.data);
    } catch (delErr) {
        console.error('Delete failed!');
        if (delErr.response) {
            console.error('Status:', delErr.response.status);
            console.error('Data:', delErr.response.data);
            console.error('Headers:', delErr.response.headers);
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

testListAndDelete();

