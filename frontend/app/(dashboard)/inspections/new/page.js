'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { inspectionsService, usersService } from '@/services/index';
import { roadsService } from '@/services/roads';
import { Card, CardBody, Button, Select, Textarea, Input } from '@/components/ui';
import { CONDITIONS } from '@/lib/constants';
import { ArrowLeft, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

export default function NewInspectionPage() {
  const router = useRouter();
  const [roads, setRoads] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [form, setForm] = useState({
    roadId: '', condition: 'Good', notes: '', inspectionDate: new Date().toISOString().split('T')[0], images: [],
  });

  useEffect(() => {
    roadsService.getAll({ limit: 100 }).then((r) => setRoads(r.data.data));
  }, []);

  const handleChange = (e) => {
    if (e.target.name === 'images') {
      const files = Array.from(e.target.files).slice(0, 5);
      setForm((f) => ({ ...f, images: files }));
      setImagePreviews(files.map((f) => URL.createObjectURL(f)));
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
      fd.append('condition', form.condition);
      fd.append('notes', form.notes);
      fd.append('inspectionDate', form.inspectionDate);
      form.images.forEach((img) => fd.append('images', img));
      await inspectionsService.create(fd);
      toast.success('Inspection recorded!');
      router.push('/inspections');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit inspection');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={18} /></button>
        <div>
          <h2 className="text-xl font-bold text-gray-900">New Inspection</h2>
          <p className="text-sm text-gray-500">Record a road condition inspection</p>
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
              <Select label="Condition *" name="condition" value={form.condition} onChange={handleChange}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input label="Inspection Date *" name="inspectionDate" type="date" value={form.inspectionDate} onChange={handleChange} required />
            </div>
            <Textarea label="Notes" name="notes" value={form.notes} onChange={handleChange} placeholder="Describe road surface, markings, drainage, hazards…" />
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Photos (up to 5)</label>
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                <div className="flex flex-col items-center gap-1 text-gray-400">
                  <Upload size={20} />
                  <p className="text-xs">Click to select images</p>
                </div>
                <input type="file" name="images" accept="image/*" multiple onChange={handleChange} className="hidden" />
              </label>
              {imagePreviews.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {imagePreviews.map((src, i) => (
                    <img key={i} src={src} alt="" className="w-16 h-16 object-cover rounded-lg border" />
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save Inspection'}</Button>
              <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
