import { useEffect, useState } from 'react';
import DiaryCard from '../../components/DiaryCard';
import { getArticles, Article } from '../../lib/api';
import Image from 'next/image';

export default function RecordPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getArticles({ status: 'published' })
      .then((all) => setArticles(all.filter((a) => !a.tags.includes('diary'))))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-20">
      <div className="justify-center mt-4 mb-3 items-center">
        <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
          山行日誌
        </p>
      </div>
      {loading && (
        <div className="flex justify-center text-gray-500 mt-10">
          <Image
            src={require('../../public/loading.gif')}
            alt="loading"
            width={250}
          />
        </div>
      )}
      {error && <p className="text-center text-red-600">{error}</p>}
      {!loading && !error && articles.length === 0 && (
        <p className="text-center text-gray-500">還沒有文章</p>
      )}
      <div className="grid md:grid-cols-3 gap-2 grid-cols-1">
        {articles.map((article) => (
          <DiaryCard
            key={article._id}
            id={article._id}
            title={article.title}
            summary={article.summary}
            image={article.image}
            tags={article.tags}
            date={new Date(article.start_date).toLocaleDateString('zh-TW')}
          />
        ))}
      </div>
    </div>
  );
}
