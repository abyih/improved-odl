import React, { useState, useEffect } from "react";
import { FaUserPlus, FaUserEdit, FaTrashAlt, FaLock, FaClock } from "react-icons/fa";

function UsersAdmin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form states
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [editUserId, setEditUserId] = useState(null);
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  // Current logged in user info to prevent self-deletion
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setCurrentUserId(u.id);
      } catch (e) {
        console.error(e);
      }
    }
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("token");
    try {
      const response = await fetch("/api/auth/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setUsers(data.users || []);
      } else {
        setError(data.error || "Failed to fetch users");
      }
    } catch (err) {
      console.error(err);
      setError("Server unreachable. Failed to retrieve users.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!username.trim() || !password.trim()) {
      setError("Username and password are required.");
      return;
    }

    const token = localStorage.getItem("token");
    try {
      const response = await fetch("/api/auth/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess(`User "${username}" created successfully.`);
        setUsername("");
        setPassword("");
        setIsAddModalOpen(false);
        fetchUsers();
      } else {
        setError(data.error || "Failed to create user");
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Failed to add user.");
    }
  };

  const handleOpenEditModal = (user) => {
    setEditUserId(user.id);
    setEditUsername(user.username);
    setEditPassword("");
    setIsEditModalOpen(true);
    setError("");
    setSuccess("");
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!editUsername.trim()) {
      setError("Username is required.");
      return;
    }

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/auth/users/${editUserId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: editUsername,
          password: editPassword, // empty password is ignored in backend
        }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess(`User info updated successfully.`);
        setIsEditModalOpen(false);
        fetchUsers();
      } else {
        setError(data.error || "Failed to update user");
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Failed to update user.");
    }
  };

  const handleDeleteUser = async (user) => {
    setError("");
    setSuccess("");
    if (user.id === currentUserId) {
      setError("You cannot delete your own active account!");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete user "${user.username}"?`)) {
      return;
    }

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/auth/users/${user.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess(`User "${user.username}" deleted successfully.`);
        fetchUsers();
      } else {
        setError(data.error || "Failed to delete user");
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Failed to delete user.");
    }
  };

  const filteredUsers = users.filter((user) =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-blue-900 tracking-tight">
            User Management
          </h1>
          <p className="text-gray-500 mt-1">
            Manage application security users, create accounts, and reset credentials.
          </p>
        </div>
        <button
          onClick={() => {
            setUsername("");
            setPassword("");
            setIsAddModalOpen(true);
            setError("");
            setSuccess("");
          }}
          className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium py-2.5 px-4 rounded-lg shadow-sm hover:shadow-md transition duration-200 cursor-pointer text-sm sm:text-base"
        >
          <FaUserPlus />
          <span>Add User</span>
        </button>
      </div>

      {/* Feedback Alerts */}
      {success && (
        <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-r-lg text-green-700 font-medium shadow-sm animate-fade-in flex items-center justify-between text-sm sm:text-base">
          <span>{success}</span>
          <button onClick={() => setSuccess("")} className="text-green-500 hover:text-green-700 font-bold ml-2">×</button>
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg text-red-700 font-medium shadow-sm animate-fade-in flex items-center justify-between text-sm sm:text-base">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-red-500 hover:text-red-700 font-bold ml-2">×</button>
        </div>
      )}

      {/* Stats and Search bar card */}
      <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-50 text-blue-800 rounded-lg p-3">
            <FaLock className="text-xl" />
          </div>
          <div>
            <div className="text-sm font-medium text-gray-500">Security Credentials</div>
            <div className="text-2xl font-bold text-gray-800">{users.length} Active Accounts</div>
          </div>
        </div>

        <div className="w-full md:w-72">
          <input
            type="text"
            placeholder="Search username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
          />
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-700 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading database users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-20 text-center text-gray-500">
            {searchTerm ? "No users match your search." : "No users in database."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-700 font-semibold border-b text-sm">
                  <th className="py-3.5 px-6">ID</th>
                  <th className="py-3.5 px-6">Username</th>
                  <th className="py-3.5 px-6">Created At</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-800 text-sm">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition duration-150">
                    <td className="py-4 px-6 font-mono text-gray-500">{user.id}</td>
                    <td className="py-4 px-6 font-semibold">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
                          {user.username[0].toUpperCase()}
                        </span>
                        <span>
                          {user.username}
                          {user.id === currentUserId && (
                            <span className="ml-2 bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded font-normal">
                              You
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <FaClock className="text-gray-400" />
                        <span>{user.createdAt ? new Date(user.createdAt).toLocaleString() : "N/A"}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleOpenEditModal(user)}
                          className="text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition cursor-pointer"
                          title="Edit User"
                        >
                          <FaUserEdit />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          disabled={user.id === currentUserId}
                          className="text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title={user.id === currentUserId ? "Cannot delete yourself" : "Delete User"}
                        >
                          <FaTrashAlt />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-zoom-in">
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Add Security User</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-white hover:text-gray-200 text-xl font-bold">×</button>
            </div>
            <form onSubmit={handleAddUser} className="p-6 flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  placeholder="e.g. cloud_admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full border rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-gray-800"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-gray-800"
                  required
                />
              </div>
              <div className="flex gap-3 justify-end mt-4">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg shadow transition cursor-pointer"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-zoom-in">
            <div className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Edit Security Credentials</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-white hover:text-gray-200 text-xl font-bold">×</button>
            </div>
            <form onSubmit={handleEditUser} className="p-6 flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full border rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-gray-800"
                  required
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-semibold text-gray-700">New Password</label>
                  <span className="text-xs text-gray-400 font-normal">(Leave blank to keep current)</span>
                </div>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full border rounded-lg py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-gray-800"
                />
              </div>
              <div className="flex gap-3 justify-end mt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg shadow transition cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersAdmin;
