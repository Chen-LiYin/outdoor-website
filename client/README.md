<a name="readme-top"></a>

<!-- About this Project -->
<h1 align="center">戶外文章部落格</h1>
<h4 align="center">介紹相關登山及戶外知識，相關登山紀錄</h4>

This document is written by 陳俐吟 [@Chen-LiYin](https://github.com/Chen-LiYin)

# outdoor-website

## Table of Contents

> 閱讀過程中可以善用左上方 GitHub 內建目錄

[outdoor-website](#outdoor-website)

- [outdoor-website](#outdoor-website)
  - [Table of Contents](#table-of-contents)
    - [參考網站](#參考網站)
    - [Built With](#built-with)
    - [模組功能](#模組功能)
    - [安裝](#安裝)
    - [執行網頁](#執行網頁)

### 參考網站

- [浪跡旅攝](https://wellkangtoworld.com/)
- [中央登山社](https://ncumt.student.ncu.edu.tw/)
- [秘密基地](https://secretbaseoutdoor.com/)

### Built With

![Ubuntu](https://img.shields.io/badge/Ubuntu-E95420?style=for-the-badge&logo=ubuntu&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white) ![NextJS](https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white) ![express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express) ![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Git](https://img.shields.io/badge/GIT-E44C30?style=for-the-badge&logo=git&logoColor=white) ![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white) ![Figma](https://img.shields.io/badge/Figma-F24E1E?style=for-the-badge&logo=figma&logoColor=white) ![Postman](https://img.shields.io/badge/Postman-FF6C37?style=for-the-badge&logo=Postman&logoColor=white)

| 項目類別                     | 需求內容                          |
| ---------------------------- | --------------------------------- |
| 作業系統(OS)                 | Ubuntu 22.04 LTS                  |
| 網站前端(Front End)          | TypeScript(Next.js)、Tailwind CSS |
| 網站後端(Back End)           | node.js、expresss                 |
| 資料庫(Database)             | MongoDB、Mongoose                 |
| 版本控制與程式碼託管平台     | Git、GitHub                       |
| UI/UX 設計(Interface Design) | Figma                             |
| API 測試(API Testing)        | Postman                           |

<p align="right"><a href="#readme-top">back to top</a></p>

### 模組功能

- 文章模組
  - 新增文章
    - 可以圖文並茂，並可以註解圖片內容
    - 使用ckeditor5方式寫文章
  - 修改文章
  - 刪除文章
  - 目錄模組(可以增加SEO)
  - 標籤模組
  - 相關文章推薦
  - 留言模組
    - 和信箱連動
- 相簿模組
- 影片模組(放YT影片連結)
- 地圖模組
  - 可以連動從去過的登山路線
  - 地圖分層(古道類、百岳類、魯地圖、中級山類簡介)
- 後台模組(可以新增文章、新增影片連結等)

<p align="right"><a href="#readme-top">back to top</a></p>

### 安裝

1. Clone the repo
   ```sh
   git clone git@github.com:Chen-LiYin/outdoor-website.git
   ```
2. install npm
   ```sh
   npm install
   ```
3. 新增.env檔案

   ```sh
    REPLICATE_API_KEY=
    UPSTASH_REDIS_REST_URL=
    UPSTASH_REDIS_REST_TOKEN=
    NEXT_PUBLIC_UPLOAD_API_KEY=
    CLIENT_CREDENTIALS_PATH=/path/to/client_credentials.json
    GOOGLE_CALENDAR_ID=your_calendar_id
   NEXT_PUBLIC_MAPBOX_API_KEY=your_Thunderforest_api
   ```

      <p align="right"><a href="#readme-top">back to top</a></p>

   ### 執行網頁
   1. 要先切到當前的資料夾

   ```sh
   npm run dev
   ```
