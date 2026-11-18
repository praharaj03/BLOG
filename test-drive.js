// Test script to verify Google Drive configuration
// Run with: node test-drive.js

require('@next/env').loadEnvConfig(process.cwd());
const { Readable } = require('node:stream');
const { google } = require('googleapis');

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

async function testDriveConfig() {
  console.log('Testing Google Drive Configuration...\n');

  // Check environment variables
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  console.log('1. Checking environment variables:');
  console.log(`   ✓ GOOGLE_SERVICE_ACCOUNT_EMAIL: ${email ? 'Set' : 'MISSING'}`);
  console.log(`   ✓ GOOGLE_PRIVATE_KEY: ${key ? 'Set' : 'MISSING'}`);
  console.log(`   ✓ GOOGLE_DRIVE_FOLDER_ID: ${folderId || 'MISSING'}`);

  if (!email || !key || !folderId) {
    console.log('\n❌ Missing required environment variables!');
    return;
  }

  console.log('\n2. Testing authentication...');
  try {
    const auth = new google.auth.JWT({
      email,
      key,
      scopes: SCOPES,
    });

    const drive = google.drive({ version: 'v3', auth });

    console.log('   ✓ Authentication successful');

    console.log('\n3. Testing folder access...');
    const folderRes = await drive.files.get({
      fileId: folderId,
      fields: 'id, name, mimeType, capabilities',
      supportsAllDrives: true,
    });

    console.log(`   ✓ Folder found: ${folderRes.data.name}`);
    console.log(`   ✓ Can create files: ${folderRes.data.capabilities?.canAddChildren || 'Unknown'}`);

    console.log('\n4. Testing file upload...');
    const testContent = Buffer.from('Test image upload');
    const uploadRes = await drive.files.create({
      requestBody: {
        name: 'test-upload.txt',
        parents: [folderId],
      },
      media: {
        mimeType: 'text/plain',
        body: Readable.from(testContent),
      },
      fields: 'id, name',
      supportsAllDrives: true,
    });

    console.log(`   ✓ Test file uploaded: ${uploadRes.data.name} (ID: ${uploadRes.data.id})`);

    console.log('\n5. Cleaning up test file...');
    await drive.files.delete({
      fileId: uploadRes.data.id,
      supportsAllDrives: true,
    });
    console.log('   ✓ Test file deleted');

    console.log('\n✅ All tests passed! Your Google Drive configuration is working correctly.');
  } catch (error) {
    console.log('\n❌ Error occurred:');
    console.log(error.message);
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testDriveConfig();
