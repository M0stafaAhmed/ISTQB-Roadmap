import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',fullyParallel:false,workers:1,timeout:30000,retries:0,reporter:'list',use:{baseURL:'http://127.0.0.1:4321',...devices['Desktop Chrome']},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4321',url:'http://127.0.0.1:4321',reuseExistingServer:false,timeout:30000}});
