import { useEffect, useState } from "react";
import api from "../services/api";

function DriverAttendance() {

    const [students, setStudents] = useState([]);

    useEffect(() => {

        loadStudents();

    }, []);

    const loadStudents = async () => {

        try {

            const driverId =
                localStorage.getItem("driverId");

            const response =
                await api.get(`/Drivers/${driverId}/students`);

            setStudents(response.data);

        }
        catch (error) {

            console.log(error);

        }

    };

    const markBoarded = async (studentId) => {

        try {

            await api.put(`/Drivers/board/${studentId}`);

            alert("Boarding Updated");

            loadStudents();

        }
        catch (error) {

            console.log(error);

        }

    };
        const markDropped = async (studentId) => {

        try {

            await api.put(`/Drivers/drop/${studentId}`);

            alert("Drop Updated");

            loadStudents();

        }
        catch (error) {

            console.log(error);

        }

    };

    return (

        <div className="container mt-4">

            <h2 className="mb-4">
                🚌 Driver Attendance Management
            </h2>

            <div className="card shadow">

                <div className="card-header bg-primary text-white">

                    Assigned Students

                </div>

                <div className="card-body">

                    <table className="table table-bordered table-striped">

                        <thead className="table-dark">

                            <tr>

                                <th>ID</th>

                                <th>Name</th>

                                <th>Class</th>

                                <th>Boarding</th>

                                <th>Drop</th>

                                <th>Actions</th>

                            </tr>

                        </thead>

                        <tbody>

{
    students.length === 0 ?

        <tr>
            <td colSpan="6" className="text-center">
                No Students Assigned
            </td>
        </tr>

        :

        students.map((student) => (

            <tr key={student.studentId}>

                <td>{student.studentId}</td>

                <td>{student.studentName}</td>

                <td>{student.class}</td>

                <td>

                    {
                        student.boardingStatus == null ?

                            <span className="badge bg-secondary">
                                Pending
                            </span>

                            :

                            <span className="badge bg-success">
                                {student.boardingStatus}
                            </span>

                    }

                </td>

                <td>

                    {
                        student.dropStatus == null ?

                            <span className="badge bg-secondary">
                                Pending
                            </span>

                            :

                            <span className="badge bg-primary">
                                {student.dropStatus}
                            </span>

                    }

                </td>

                <td>

                    <button
                        className="btn btn-success btn-sm me-2"
                        onClick={() => markBoarded(student.studentId)}
                        disabled={student.boardingStatus === "Boarded"}
                    >
                        Board
                    </button>

                    <button
                        className="btn btn-warning btn-sm"
                        onClick={() => markDropped(student.studentId)}
                        disabled={student.dropStatus === "Dropped"}
                    >
                        Drop
                    </button>

                </td>

            </tr>

        ))

}

</tbody>
                        

                    </table>

                </div>

            </div>

        </div>

    );

}

export default DriverAttendance;