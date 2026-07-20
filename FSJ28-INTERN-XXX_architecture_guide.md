# FSJ28-INTERN-XXX Smart School Bus Management System

| Project ID | Domain | AI/ML Feature |
| :--- | :--- | :--- |
| **FSJ28-INTERN-XXX** | Education / Smart Transportation | AI-based Bus Arrival Time Prediction (ETA) + Driver Performance Score Classification using GPS coordinates, route history, traffic conditions, and driving behavior telemetry (sudden braking, overspeeding, sharp turns). |

## Project Idea & Concept
The **Smart School Bus Management System** is an enterprise-grade transit security and logistics platform designed to optimize student safety and streamline school transportation. The system provides administrators with a centralized control center to manage students, buses, drivers, routes, and notification logs. By integrating QR-code automated attendance and live GPS telemetry, parents can track bus locations in real-time, view dynamic ETA predictions, and receive instant boarding/deboarding updates. Drivers utilize a specialized mobile web view to manage passenger manifests, scan student boarding credentials, and broadcast telemetry updates.

## Key Modules
* **Multi-Role Authentication & Access Control:** Secure portal logins and session management for Administrators, Parents, and Drivers with distinct permission levels.
* **Fleet & Route Logistics Engine:** Administrative modules for registering, updating, and mapping students, buses, drivers, and multi-stop bus routes.
* **QR Code Attendance System:** Automatic student check-in/check-out via QR scan, linking scanning events with precise time and driver credentials.
* **Real-Time GPS Location & Tracking Service:** Dynamic tracking pipeline streaming coordinate logs to parents and feeding transit updates to maps.
* **AI Analytics & Dispatch Operations:** Predictive backend calculating real-time ETAs, assessing driver safety scores, managing emergency alarms, and generating compliance dashboards.

## Architecture Components
* **React JS Frontend:** A responsive Web UI built with React 18, Bootstrap 5 (for styled grid systems and responsive components), Axios (for client-side HTTP communication), and React Router (for SPA client routing).
* **ASP.NET Core Web API Backend:** High-performance RESTful service built on .NET 8.0, handling request routing, security policies, token management, dynamic database schema migrations, and communication with the AI service.
* **MySQL Database:** Relational database storing persistent records for authentication, students, bus assets, drivers, stops, routes, attendance history, notification logs, driver reviews, and emergency alerts.
* **Python Flask AI/ML Microservice:** Independent service hosting analytical models for ETA calculation and driver safety profiling, exposed via REST APIs.
* **Core Integration Services:**
  * *QR Code Generation & Scanner*: Library to generate unique student scan tokens and interface with device cameras.
  * *GPS Location Simulation Module*: Background hosted service simulating real-time coordinates, speed, and driving behavior events.
  * *Intelligent Notification Service*: Alert delivery engine sending immediate boarding and geofence notifications to parents.
  * *Google Maps API (Future Enhancement)*: Map visualization for live tracking, route display, and stops.

## AI / ML Feature Details
* **Bus Arrival Time Prediction (ETA):** 
  * *Model Type:* Regression (e.g., Random Forest Regressor or XGBoost).
  * *Target Variable:* Estimated Time of Arrival (ETA) in minutes to subsequent bus stops.
  * *Features:* Current GPS latitude/longitude, elapsed transit time, distance to next stop, time of day, traffic density coefficient, and historical route segment durations.
* **Driver Performance Score Classification:**
  * *Model Type:* Multi-class Classifier (e.g., Random Forest Classifier or SVM).
  * *Inputs:* Telemetry events logged by the vehicle's onboard simulator (overspeeding counts, sudden braking incidents, sharp/irregular turns, and smooth acceleration indexes).
  * *Output:* Classification category rating driver safety behavior into four categories: `Excellent`, `Good`, `Average`, or `Needs Improvement`.

## Recommended Libraries & Tools
* **Frontend Stack:** React JS (18+), Bootstrap (5+), Axios, React Router DOM (6+), Recharts or Chart.js (for driver performance and attendance data visualization)
* **Backend Stack:** C#, .NET 8.0, ASP.NET Core Web API, Entity Framework Core (EF Core) or ADO.NET (MySql.Data), Swagger UI (for API documentation and testing)
* **Database Stack:** MySQL Server (8.x), MySQL Workbench
* **AI/ML Service Stack:** Python (3.10+), Flask (2.x), Pandas (data manipulation), NumPy (numerical operations), Scikit-learn (model training and scoring), Joblib (model serialization)
* **Development Tools:** Visual Studio 2022, Visual Studio Code, Git, GitHub

## Implementation Flow (Step-by-Step)
1. **Administrative Registration:** The school administrator logs into the React dashboard and registers buses, drivers, routes, and students, establishing relational mappings in the MySQL database.
2. **Student Routing & Roster Generation:** The administrator assigns students to routes and buses, triggering the QR code service to generate unique boarding codes for each student.
3. **Parent & Driver Portal Initialization:** Parents log into the parent view using student credentials to check assigned details, while drivers authenticate on their portal to load their student passenger manifest.
4. **QR Attendance Capture:** As students board the bus, the driver uses the React QR scanner. The client makes a POST request to `/api/attendance/scan`, recording boarding timestamp and GPS coordinates in the database.
5. **Real-time Parent Notification:** The database insert triggers a notification event; the C# backend dispatches an email or SMS notification informing the parent that their child has safely boarded.
6. **Telemetry Transmission:** During transit, the bus location module sends periodic telemetry updates (latitude, longitude, speed, accelerometry events) to the `/api/buslocation/update` endpoint.
7. **AI Prediction Invocation:** The C# backend pushes telemetry data to the Python Flask AI service. The regression model returns the updated ETA, and the safety model logs event flags.
8. **Live Parent Tracking View:** The parent dashboard requests real-time location and prediction status, displaying the bus position, route trail, running status, and predicted arrival time.
9. **Performance Assessment & Reports:** At the end of a shift, the AI service classifies the driver's safety score. The admin accesses the Reports dashboard to view aggregated attendance reports, vehicle utilization logs, and safety ratings.
