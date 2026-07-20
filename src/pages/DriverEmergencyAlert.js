import { useState } from "react";
import api from "../services/api";

function DriverEmergencyAlert() {

    const [alertData, setAlertData] = useState({

        
    driverId: Number(localStorage.getItem("driverId")),

    busId: Number(localStorage.getItem("busId")),

        reason: "",

        message: ""

    });

    const handleChange = (e) => {

        setAlertData({

            ...alertData,

            [e.target.name]: e.target.value

        });

    };
      const sendAlert = async () => {

    console.log("Sending:", alertData);

    try {

        const response = await api.post(
            "/EmergencyAlert",
            alertData
        );

        console.log(response.data);

        alert("Emergency Alert Sent!");

    }
    catch (error) {

        console.log("Status:", error.response?.status);

        console.log("Error:", error.response?.data);

        alert(JSON.stringify(error.response?.data));

    }

};
   
        return (

        <div className="container mt-4">

            <div className="card shadow">

                <div className="card-header bg-danger text-white">

                    🚨 Emergency Alert

                </div>

                <div className="card-body">

                    <div className="mb-3">

                        <label>Reason</label>

                        <select
                            className="form-control"
                            name="reason"
                            value={alertData.reason}
                            onChange={handleChange}
                        >

                            <option value="">
                                Select Reason
                            </option>

                            <option>
                                Bus Breakdown
                            </option>

                            <option>
                                Traffic Delay
                            </option>

                            <option>
                                Medical Emergency
                            </option>

                            <option>
                                Accident
                            </option>

                            <option>
                                Other
                            </option>

                        </select>

                    </div>

                    <div className="mb-3">

                        <label>Message</label>

                        <textarea
                            className="form-control"
                            rows="4"
                            name="message"
                            value={alertData.message}
                            onChange={handleChange}
                        />

                    </div>

                    <button
                        className="btn btn-danger"
                        onClick={sendAlert}
                    >

                        🚨 Send Emergency Alert

                    </button>

                </div>

            </div>

        </div>

    );

}

export default DriverEmergencyAlert;