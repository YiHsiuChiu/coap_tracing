#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * 計算多個 CSV 文件的平均值
 * 使用方法：
 * node calculate_average.js file1.csv file2.csv file3.csv
 * 或
 * node calculate_average.js -d directory_with_csv_files
 */

function parseCSV(content) {
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',');
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',');
    const row = {};
    
    headers.forEach((header, index) => {
      const value = values[index];
      // 嘗試轉換為數字，如果失敗則保持原字串
      const numValue = parseFloat(value);
      row[header.trim()] = isNaN(numValue) ? value : numValue;
    });
    
    data.push(row);
  }
  
  return { headers, data };
}

function calculateAverages(allData) {
  if (allData.length === 0) {
    throw new Error('沒有數據可以計算平均值');
  }
  
  const headers = allData[0].headers;
  const numericFields = ['avg_latency_ms', 'iterations', 'iterations_rate', 'vus', 'vus_max', 'dropped_iterations', 'failed_rate'];
  
  // 找出所有文件中的最大行數（以防某些文件行數不同）
  const maxRows = Math.max(...allData.map(d => d.data.length));
  
  const averagedData = [];
  
  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    const averagedRow = {};
    
    headers.forEach(header => {
      const values = [];
      
      // 收集所有文件在這一行的此欄位的值
      allData.forEach(fileData => {
        if (fileData.data[rowIndex] && fileData.data[rowIndex][header] !== undefined) {
          values.push(fileData.data[rowIndex][header]);
        }
      });
      
      if (numericFields.includes(header.trim())) {
        // 對數值欄位計算平均值
        const numericValues = values.filter(v => typeof v === 'number' && !isNaN(v));
        if (numericValues.length > 0) {
          const average = numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length;
          averagedRow[header] = parseFloat(average.toFixed(6));
        } else {
          averagedRow[header] = 0;
        }
      } else {
        // 對非數值欄位，使用第一個非空值
        averagedRow[header] = values.find(v => v !== undefined && v !== '') || '';
      }
    });
    
    averagedData.push(averagedRow);
  }
  
  return { headers, data: averagedData };
}

function formatCSV(headers, data) {
  const csvLines = [headers.join(',')];
  
  data.forEach(row => {
    const line = headers.map(header => row[header] || '').join(',');
    csvLines.push(line);
  });
  
  return csvLines.join('\n');
}

function findCSVFiles(directory) {
  try {
    const files = fs.readdirSync(directory);
    return files
      .filter(file => file.endsWith('.csv'))
      .map(file => path.join(directory, file));
  } catch (error) {
    throw new Error(`無法讀取目錄 ${directory}: ${error.message}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('使用方法:');
    console.error('  node calculate_average.js file1.csv file2.csv file3.csv');
    console.error('  node calculate_average.js -d directory_with_csv_files');
    console.error('  node calculate_average.js -d directory_with_csv_files -o output.csv');
    process.exit(1);
  }
  
  let csvFiles = [];
  let outputFile = null;
  
  // 解析命令行參數
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-d' && i + 1 < args.length) {
      // 目錄模式
      csvFiles = findCSVFiles(args[i + 1]);
      i++; // 跳過目錄名稱
    } else if (args[i] === '-o' && i + 1 < args.length) {
      // 輸出文件
      outputFile = args[i + 1];
      i++; // 跳過文件名稱
    } else if (!args[i].startsWith('-')) {
      // CSV 文件
      csvFiles.push(args[i]);
    }
  }
  
  if (csvFiles.length === 0) {
    console.error('錯誤: 找不到 CSV 文件');
    process.exit(1);
  }
  
  console.log(`找到 ${csvFiles.length} 個 CSV 文件:`);
  csvFiles.forEach((file, index) => {
    console.log(`  ${index + 1}. ${file}`);
  });
  
  try {
    // 讀取所有 CSV 文件
    const allData = csvFiles.map(file => {
      console.log(`正在讀取: ${file}`);
      const content = fs.readFileSync(file, 'utf8');
      return parseCSV(content);
    });
    
    // 驗證所有文件的表頭是否一致
    const firstHeaders = allData[0].headers;
    const headersMatch = allData.every(data => 
      data.headers.length === firstHeaders.length &&
      data.headers.every((header, index) => header === firstHeaders[index])
    );
    
    if (!headersMatch) {
      console.warn('警告: 不是所有文件的表頭都一致，將使用第一個文件的表頭');
    }
    
    // 計算平均值
    console.log('正在計算平均值...');
    const averaged = calculateAverages(allData);
    
    // 生成輸出
    const outputCSV = formatCSV(averaged.headers, averaged.data);
    
    if (outputFile) {
      fs.writeFileSync(outputFile, outputCSV);
      console.log(`✅ 平均值已儲存到: ${outputFile}`);
    } else {
      console.log('\n📊 平均值結果:');
      console.log('================');
      console.log(outputCSV);
    }
    
    // 顯示統計信息
    console.log('\n📈 統計信息:');
    console.log(`- 處理的文件數量: ${csvFiles.length}`);
    console.log(`- 數據行數: ${averaged.data.length}`);
    console.log(`- 數值欄位: avg_latency_ms, iterations, iterations_rate, vus, vus_max, dropped_iterations, failed_rate`);
    
  } catch (error) {
    console.error(`錯誤: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
