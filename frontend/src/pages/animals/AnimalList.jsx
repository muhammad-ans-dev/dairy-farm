/**
 * AnimalList — Table view of all animals with search and actions
 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import animalService from '../../services/animalService';
import { useRoutePrefix } from '../../hooks/useRoutePrefix';
import { useAuth } from '../../hooks/useAuth';

const AnimalList = () => {
    const [animals, setAnimals] = useState([]);
    const [statusFilter, setStatusFilter] = useState('active');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [deleteId, setDeleteId] = useState(null);
    const navigate = useNavigate();
    const prefix = useRoutePrefix();
    const { adminUser } = useAuth();

    useEffect(() => {
        const fetchAnimals = async () => {
            try {
                const data = await animalService.getAll();
                setAnimals(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchAnimals();
    }, []);

    const columns = [
        { header: 'Tag', accessor: 'tag', render: (row) => <span className="font-mono text-xs font-semibold text-primary-600">{row.tag}</span> },
        { header: 'Name', accessor: 'name', render: (row) => <span className="font-medium">{row.name}</span> },
        { header: 'Breed', accessor: 'breed' },
        {
            header: 'Branch',
            accessor: 'branch',
            render: (row) => (
                <span className={row.branch?.name ? 'text-surface-700' : 'font-semibold text-amber-600'}>
                    {row.branch?.name || 'Needs assignment'}
                </span>
            ),
        },
        { header: 'Age', accessor: 'age', render: (row) => `${row.age} yrs` },
        { header: 'Gender', accessor: 'gender' },
        {
            header: 'Latest Milk',
            accessor: 'milkProduction',
            render: (row) => (
                <div>
                    <p className="font-semibold text-primary-700">{row.milkProduction || 0} L/day</p>
                    <p className="text-xs text-surface-400">{row.latestMilkDate || 'No milk record'}</p>
                </div>
            ),
        },
        { header: 'Health', accessor: 'healthStatus', render: (row) => <StatusBadge status={row.healthStatus} /> },
        { header: 'Status', accessor: 'status', render: (row) => <StatusBadge status={row.status} /> },
    ];

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await animalService.delete(deleteId);
            setAnimals((prev) => prev.filter((a) => a._id !== deleteId));
        } catch (err) {
            console.error('Delete animal error:', err);
        } finally {
            setDeleteId(null);
        }
    };

    const filteredAnimals = animals.filter(animal => {
        if (statusFilter === 'all') return true;
        return animal.status === statusFilter;
    });

    return (
        <div className="space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-800">Animals</h1>
                    <p className="text-surface-500 text-sm">Manage your livestock records</p>
                </div>
                <Link
                    to={`${prefix}/animals/add`}
                    className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-all shadow-md"
                >
                    + Add Animal
                </Link>
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1 bg-surface-100 rounded-xl p-1 w-fit">
                {[
                    { id: 'active', label: 'Active' },
                    { id: 'sold', label: 'Sold' },
                    { id: 'deceased', label: 'Deceased' },
                    { id: 'all', label: 'All' },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setStatusFilter(tab.id)}
                        className={`py-1.5 px-4 rounded-lg text-xs font-semibold transition-all ${statusFilter === tab.id
                            ? 'bg-white text-surface-800 shadow-sm'
                            : 'text-surface-500 hover:text-surface-700'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <DataTable
                columns={columns}
                data={filteredAnimals}
                loading={loading}
                error={error}
                searchPlaceholder="Search by name, breed, tag..."
                emptyIcon="🐄"
                emptyTitle="No animals yet"
                emptyMessage="Start by adding your first animal to the farm."
                actions={(row) => (
                    <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => navigate(`${prefix}/animals/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 font-medium">View</button>
                        <button onClick={() => navigate(`${prefix}/animals/edit/${row._id}`)} className="px-2.5 py-1 text-xs rounded-lg bg-accent-50 text-accent-600 hover:bg-accent-100 font-medium">Edit</button>
                        {adminUser?.role === 'owner' && (
                            <button onClick={() => setDeleteId(row._id)} className="px-2.5 py-1 text-xs rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Delete</button>
                        )}
                    </div>
                )}
            />
            <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Animal?" message="This action cannot be undone. The animal record will be permanently removed." />
        </div>
    );
};

export default AnimalList;
