import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

type Rules = any;

export default function RulesPage(){
  const { groupId } = useParams();
  const [rules, setRules] = useState<Rules | null>(null);

  useEffect(()=>{ (async()=>{
    const res = await axios.get(`/api/groups/${groupId}/rules`);
    setRules(res.data);
  })(); },[groupId]);

  const save = async()=>{
    await axios.put(`/api/groups/${groupId}/rules`, { data: rules });
    alert('Saved');
  };

  if(!rules) return <div className="p-4">Loading…</div>;

  return (
    <div className="p-4 max-w-xl space-y-4">
      <div className="flex gap-2 items-center mb-4">
        <h1 className="text-xl font-bold">Rules</h1>
        <a className="btn" href={`/groups/${groupId}/schedule`}>Back to Schedule</a>
      </div>
      
      <label className="block">Shift Start (HH:MM)
        <input 
          className="input" 
          value={rules.shift.start} 
          onChange={e=>setRules({...rules, shift:{...rules.shift, start:e.target.value}})} 
        />
      </label>
      
      <label className="block">Shift Length (hrs)
        <input 
          className="input" 
          type="number" 
          value={rules.shift.length_hours} 
          onChange={e=>setRules({...rules, shift:{...rules.shift, length_hours:Number(e.target.value)}})} 
        />
      </label>
      
      <label className="block">Weekend Policy
        <select 
          className="input" 
          value={rules.weekend_policy} 
          onChange={e=>setRules({...rules, weekend_policy:e.target.value})}
        >
          <option value="normal">Normal</option>
          <option value="split">Split</option>
          <option value="fri_sat_sun">Fri+Sat+Sun</option>
        </select>
      </label>
      
      <div className="flex gap-2">
        <button className="btn" onClick={save}>Save</button>
      </div>
    </div>
  );
}
