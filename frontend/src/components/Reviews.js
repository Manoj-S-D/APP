import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../utils/errors';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const StarRating = ({ rating, size = 16, interactive = false, onChange }) => {
  const [hover, setHover] = useState(0);
  const displayRating = hover || rating;

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(star => (
        <Star
          key={star}
          size={size}
          className={`${star <= displayRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} ${interactive ? 'cursor-pointer' : ''}`}
          onClick={interactive ? () => onChange?.(star) : undefined}
          onMouseEnter={interactive ? () => setHover(star) : undefined}
          onMouseLeave={interactive ? () => setHover(0) : undefined}
          data-testid={interactive ? `star-${star}` : undefined}
        />
      ))}
    </div>
  );
};

export const ReviewSummary = ({ itemId }) => {
  const [summary, setSummary] = useState({ average_rating: 0, total_reviews: 0 });

  useEffect(() => {
    if (itemId) {
      axios.get(`${API}/reviews/item/${itemId}/summary`)
        .then(res => setSummary(res.data))
        .catch(() => {});
    }
  }, [itemId]);

  if (summary.total_reviews === 0) return null;

  return (
    <div className="flex items-center gap-1 text-xs" data-testid={`review-summary-${itemId}`}>
      <Star size={12} className="fill-yellow-400 text-yellow-400" />
      <span className="font-bold">{summary.average_rating}</span>
      <span className="text-gray-500">({summary.total_reviews})</span>
    </div>
  );
};

export const ReviewForm = ({ itemId, itemName, orderId, onSuccess }) => {
  const { token } = useAuth();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API}/reviews/`, {
        item_id: itemId,
        order_id: orderId,
        rating,
        review_text: text || null
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Review submitted!');
      setRating(0);
      setText('');
      onSuccess?.();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to submit'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-orange-50 rounded-xl p-4" data-testid={`review-form-${itemId}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm">{itemName}</span>
        <StarRating rating={rating} size={20} interactive onChange={setRating} />
      </div>
      <textarea
        placeholder="Share your experience (optional)"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full px-3 py-2 border-2 rounded-lg text-sm mb-2"
        rows="2"
        data-testid={`review-text-${itemId}`}
      />
      <button
        onClick={handleSubmit}
        disabled={submitting || rating === 0}
        className="btn-primary text-sm py-1 px-4 disabled:opacity-50"
        data-testid={`submit-review-${itemId}`}
      >
        {submitting ? 'Submitting...' : 'Submit Review'}
      </button>
    </div>
  );
};

export const ReviewList = ({ itemId }) => {
  const [data, setData] = useState({ reviews: [], average_rating: 0, total_reviews: 0 });

  useEffect(() => {
    if (itemId) {
      axios.get(`${API}/reviews/item/${itemId}`)
        .then(res => setData(res.data))
        .catch(() => {});
    }
  }, [itemId]);

  if (data.total_reviews === 0) {
    return <div className="text-sm text-gray-500 py-4">No reviews yet. Be the first to review!</div>;
  }

  return (
    <div className="space-y-3" data-testid={`review-list-${itemId}`}>
      <div className="flex items-center gap-3 pb-3 border-b">
        <div className="text-3xl font-bold text-primary">{data.average_rating}</div>
        <div>
          <StarRating rating={Math.round(data.average_rating)} size={16} />
          <div className="text-xs text-gray-500">{data.total_reviews} reviews</div>
        </div>
      </div>
      {data.reviews.slice(0, 5).map(r => (
        <div key={r.id} className="border-b pb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-sm">{r.user_name}</span>
            <StarRating rating={r.rating} size={12} />
          </div>
          {r.review_text && <p className="text-sm text-gray-600">{r.review_text}</p>}
          <div className="text-xs text-gray-400 mt-1">{new Date(r.created_at).toLocaleDateString()}</div>
        </div>
      ))}
    </div>
  );
};
