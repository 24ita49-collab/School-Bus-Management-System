import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
} from "chart.js";

import { Bar } from "react-chartjs-2";

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

function ReportsChart({ students, buses, drivers, routes, attendance }) {

    const data = {
        labels: [
            "Students",
            "Buses",
            "Drivers",
            "Routes",
            "Attendance"
        ],

        datasets: [
            {
                label: "Total Records",

                data: [
                    students.length,
                    buses.length,
                    drivers.length,
                    routes.length,
                    attendance.length
                ]
            }
        ]
    };

    return (

        <div className="card shadow p-4 mt-4">

            <h4 className="mb-3">
                Reports Analytics
            </h4>

            <Bar data={data} />

        </div>

    );

}

export default ReportsChart;