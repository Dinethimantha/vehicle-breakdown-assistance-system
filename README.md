 🚗 Vehicle Assist – Vehicle Breakdown Assistance System

<p align="center">
  A MERN Stack Web Application for Smart and Reliable Roadside Assistance
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Framework-Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Completed-brightgreen?style=flat-square" alt="Project Status" />
  <img src="https://img.shields.io/badge/Stack-MERN-blue?style=flat-square" alt="MERN Stack" />
  <img src="https://img.shields.io/badge/Platform-Web-orange?style=flat-square" alt="Web Application" />
</p>

 📌 Project Overview

**Vehicle Assist** is a web-based vehicle breakdown assistance system developed using the **MERN Stack (MongoDB, Express.js, React.js, and Node.js)**.

The platform connects vehicle owners with nearby verified vehicle service providers, allowing customers to request roadside assistance whenever they experience vehicle breakdowns or emergencies.

The system provides an integrated platform for managing service requests, finding compatible service providers, tracking provider locations in real time, processing payments, and communicating between customers and service providers.

Vehicle Assist aims to improve the accessibility, efficiency, and reliability of roadside assistance services through a centralized digital solution.

 🎯 Project Objectives

- Provide a convenient platform for requesting vehicle breakdown assistance.
- Connect customers with nearby and verified service providers.
- Match service providers according to vehicle types and required services.
- Enable real-time tracking of service providers.
- Simplify booking and service management.
- Provide secure communication between customers and service providers.
- Improve transparency in payment and commission management.
- Provide administrators with centralized system management capabilities.

 ✨ Key Features

 👤 Customer Features

- Customer registration and authentication.
- Guest booking without account registration.
- Search for nearby service providers.
- Location-based provider matching.
- Vehicle type and breakdown issue selection.
- View provider details, ratings, and supported services.
- Create and manage assistance bookings.
- Track service providers in real time.
- View booking history and booking status.
- Online and manual payment options.
- Submit ratings and reviews.
- Real-time communication with service providers.
- Receive booking and service notifications.

 🔧 Service Provider Features

- Service provider registration.
- Business profile management.
- Verification document submission.
- Admin-based account verification.
- Manage supported vehicle types.
- Manage available breakdown assistance services.
- Manage service availability and operating hours.
- Receive and respond to customer booking requests.
- Update service and booking progress.
- Share live GPS location.
- Manage estimated and repair costs.
- View commission details.
- Submit commission payments with supporting information.
- Communicate with customers.
- Receive notifications.

 🛡️ Administrator Features

- Centralized administration dashboard.
- Manage customer accounts.
- Manage service provider accounts.
- Review provider verification documents.
- Approve and reject provider applications.
- Activate and deactivate provider accounts.
- Manage customer bookings.
- Monitor customer reviews and ratings.
- Manage provider commissions.
- Review commission payment submissions.
- Configure automatic commission-based provider locking.
- Manually lock and unlock provider accounts.
- Manage system notifications.
- Configure system settings.

 🛠️ Technology Stack

This project follows the **MERN Stack architecture**.

| Technology | Purpose |
|---|---|
| MongoDB | NoSQL database |
| Express.js | Backend web framework |
| React.js | Frontend user interface |
| Node.js | Backend JavaScript runtime |
| Mongoose | MongoDB object data modelling |
| JavaScript | Application development |
| Axios | HTTP communication |
| React Router | Frontend navigation |
| Socket.IO | Real-time communication |
| React Leaflet | Interactive maps |
| Leaflet | Map integration |
| Lucide React | User interface icons |
| SweetAlert2 | Interactive alerts and notifications |
| JSON Web Token | Authentication |
| PayHere | Online payment integration |
| OpenStreetMap | Map data |

 🏗️ System Architecture

The application uses a client-server architecture based on the MERN stack.

```text
                  VEHICLE ASSIST
                        |
          +-------------+-------------+
          |                           |
     React Frontend              Express API
          |                           |
   +------+------+             +------+------+
   |      |      |             |             |
Customer Provider Admin    Controllers   Middleware
   |      |      |             |             |
   +------+------+-------------+-------------+
                        |
                   Mongoose ODM
                        |
                     MongoDB
                        |
             Application Database
```

 Main System Modules

| Module | Description |
|---|---|
| Authentication | User authentication and role-based access |
| Provider Verification | Provider document verification and approval |
| Provider Management | Provider profiles, services and availability |
| Booking Management | Booking creation and request processing |
| Provider Matching | Vehicle, service and location-based matching |
| Live Tracking | Real-time GPS location sharing |
| Payment Management | Customer payment processing |
| Commission Management | Provider commission calculation and payments |
| Chat Management | Customer and provider communication |
| Notification Management | Real-time and system notifications |
| Review Management | Customer feedback and ratings |
| Administration | Centralized platform management |

 📍 Location-Based Provider Matching

Vehicle Assist uses location-based matching to identify suitable service providers.

The matching process considers:

- Customer's current location.
- Selected vehicle type.
- Required breakdown assistance service.
- Provider verification status.
- Provider availability.
- Provider service coverage radius.

This helps customers find suitable service providers within their service areas.

 🔄 Booking Workflow

1. Customer selects the vehicle type.
2. Customer selects the breakdown issue.
3. System identifies compatible nearby providers.
4. Customer selects a preferred provider.
5. Customer submits the booking request.
6. Provider accepts or rejects the request.
7. Provider updates the booking progress.
8. Customer tracks the provider's location.
9. Service provider completes the assistance.
10. Final payment and booking details are managed.
11. Customer can submit a review and rating.

 💳 Payment and Commission Management

The platform includes payment and commission management functionality.

- Online customer payment integration.
- Manual payment methods.
- Booking cost management.
- Repair cost management.
- Final booking cost calculation.
- Provider commission calculation.
- Commission payment submissions.
- Admin verification of commission payments.
- Automatic and manual provider account locking based on commission settings.

 💬 Real-Time Functionality

Socket.IO is integrated to support real-time application functionality, including:

- Customer and provider chat.
- Live provider location updates.
- Booking-related real-time events.
- Tracking status updates.

 🔐 Security Features

- JWT-based user authentication.
- Role-based access control.
- Protected frontend routes.
- Backend authorization middleware.
- Service provider verification.
- Account status validation.
- Server-side booking validation.
- Secure environment variable configuration.
- File upload validation for verification documents.

 ⚙️ Installation and Setup

 Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB or MongoDB Atlas
- Git

 1. Clone the Repository

```bash
git clone https://github.com/Dinethimantha/vehicle-breakdown-assistance-system.git
```

```bash
cd vehicle-breakdown-assistance-system
```

 2. Backend Configuration

Navigate to the backend directory:

```bash
cd backend
```

Install the required dependencies:

```bash
npm install
```

Create a `.env` file inside the backend directory.

Example configuration:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Configure any additional environment variables required by the payment gateway and other integrations.

Start the backend:

```bash
npm start
```

 3. Frontend Configuration

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open the local development URL displayed in the terminal.

📁 Project Structure

```text
vehicle-breakdown-assistance-system/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   ├── index.html
│   └── package.json
│
└── README.md
```

Note: This is a high-level overview of the project structure.

 🚀 Future Enhancements

- Dedicated mobile application.
- Advanced analytics and reporting.
- Enhanced provider recommendation system.
- Additional payment gateway integrations.
- Improved customer support functionality.

 👨‍💻 Developer

Dineth Nupehewa

Software Engineering Graduate | Full-Stack Developer

- GitHub: [Dinethimantha](https://github.com/Dinethimantha)
- Project Repository: [Vehicle Breakdown Assistance System](https://github.com/Dinethimantha/vehicle-breakdown-assistance-system)

 📄 License

This project was developed for educational and software engineering purposes.