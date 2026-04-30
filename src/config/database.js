import mongoose from 'mongoose';
import { config } from './index.js';

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('DB connection successful!');
  } catch (err) {
    console.error('DB connection failed!', err);
    process.exit(1);
  }
};

export const disconnectDB = async () => {
  await mongoose.connection.close();
};
