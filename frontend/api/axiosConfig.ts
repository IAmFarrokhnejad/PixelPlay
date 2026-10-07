import axios from "axios";

const apiUrl = import.meta.VITE_API_BASE_URL;

export default axios.create({
    baseURL: apiUrl,
    headers:{'Content-Type': 'application/json'}
})
