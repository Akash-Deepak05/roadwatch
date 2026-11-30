'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { incidentsService } from '@/services/incidents';
import { roadsService } from '@/services/roads';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardHeader, CardBody, Button, Input, Select, Textarea } from '@/components/ui';
import { INCIDENT_TYPES, SEVERITIES } from '@/lib/constants';
import { ArrowLeft, Upload, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

export default function NewIncidentPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [roads, setRoads] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [form, setForm] = useState({
    roadId: '', type: 'Pothole', severity: 'Medium',
    description: '', latitude: '', longitude: '', image: null,
  });

  useEffect(() => {
    roadsService.getAll({ limit: 100 }).then((r) => setRoads(r.data.data));
  }, []);

  const handleChange = (e) => {
    if (e.target.name === 'image') {
      const file = e.target.files[0];
      setForm((f) => ({ ...f, image: file }));
      if (file) setImagePreview(URL.createObjectURL(file));
    } else {
      setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.roadId) { toast.error('Please select a road'); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('roadId', form.roadId);
      fd.append('type', form.type);
      fd.append('severity', form.severity);
      fd.append('description', form.description);
      if (form.latitude)  fd.append('latitude',  form.latitude);
      if (form.longitude) fd.append('longitude', form.longitude);
      if (form.image)     fd.append('image',     form.image);

      const res = await incidentsService.create(fd);
      toast.success('Incident reported!');
      router.push(`/incidents/${res.data.data._id}`);
    } catch (err) {
      const errs = err.response?.data?.errors;
      const msg  = errs?.length ? errs[0].message : (err.response?.data?.message || 'Failed to report incident');
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Report Incident</h2>
          <p className="text-sm text-gray-500">Submit a new road incident</p>
        </div>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select label="Road *" name="roadId" value={form.roadId} onChange={handleChange} required>
              <option value="">Select a road…</option>
              {roads.map((r) => <option key={r._id} value={r._id}>{r.name} — {r.city}</option>)}
            </Select>

            <div className="grid grid-cols-2 gap-4">
              <Select label="Incident Type *" name="type" value={form.type} onChange={handleChange}>
                {INCIDENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Select label="Severity *" name="severity" value={form.severity} onChange={handleChange}>
                {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>

            <Textarea
              label="Description *"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the issue in detail — size, location on road, traffic impact…"
              required
            />

            <div className="grid grid-cols-2 gap-4">
              <Input label="Latitude (optional)" name="latitude" type="number" step="any" value={form.latitude} onChange={handleChange} placeholder="18.5204" />
              <Input label="Longitude (optional)" name="longitude" type="number" step="any" value={form.longitude} onChange={handleChange} placeholder="73.8567" />
            </div>

            {/* Image upload */}
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Photo (optional)</label>
              <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover rounded-xl" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-400">
                    <Upload size={24} />
                    <p className="text-sm">Click to upload image</p>
                    <p className="text-xs">JPEG, PNG or WebP · max 5 MB</p>
                  </div>
                )}
                <input type="file" name="image" accept="image/*" onChange={handleChange} className="hidden" />
              </label>
            </div>

            {form.image && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200 text-xs text-blue-700">
                <Sparkles size={14} />
                <span>Image uploaded — AI classification will run automatically after submission</span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Report Incident'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
